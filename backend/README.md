# PropFin OS — MVP Scaffold

**AI Property Finance Operating System** 的可运行最小骨架（方案 B）。

把方案 A 验证过的核心 AI 链路（`OCR → Bill Parser → Property Matching → Dedup/Anomaly → 置信度门`）
直接内置进一个 **FastAPI + PostgreSQL** 的 API 服务，并配套一个零构建的 **premium 玻璃拟态仪表盘**。

> 目标不是“看起来能跑”，而是 **`docker compose up` 后，你上传一份 PDF 账单，它真的会被抽取、匹配到物业、去重、异常检测、落入待审核或直接入库**。

---

## 架构

```
                          ┌─────────────────────────────────────┐
   PDF / 扫描件           │            FastAPI (api)             │
  ──────────────►  POST /api/ingest (multipart)                  │
                          │        └─ services/processor.py      │
                          │              │                        │
                          │   ┌──────────┴───────────────────┐   │
                          │   │  propfin (复用方案A的AI链路)  │   │
                          │   │  OCR → Parse → Match → Dedup │   │
                          │   │  → Anomaly → 置信度门(HITL)  │   │
                          │   └──────────┬───────────────────┘   │
                          │              ▼                        │
                          │   SQLAlchemy ORM ──► PostgreSQL      │
                          └─────────────────────────────────────┘
                          │  GET /  (static premium dashboard)   │
                          ▼                                       
                  浏览器 (glass-morphism UI)
```

- **后端**：FastAPI（`/api/*` REST）+ StaticFiles 托管 `static/index.html` 仪表盘
- **数据库**：PostgreSQL（生产）/ SQLite（本地测试，`DATABASE_URL` 切换，逻辑一致）
- **AI 链路**：`api/app/propfin/`（来自 `spikes/core-ai-chain`，已 100% 通过合成样本评估）
- **置信度门**：`confidence >= AUTO_ACCEPT_THRESHOLD` 自动 `accepted`；`< REVIEW_THRESHOLD` 自动 `rejected`；中间区 → `review`（人工）

---

## 快速开始

### A. Docker（生产形态，一键起）

```bash
cd spikes/mvp-scaffold
cp .env.example .env          # 按需修改（默认即可本地跑）
docker compose up --build
# 打开 http://localhost:8000
```

启动后自动建表 + 注入示例物业（4 套澳洲房产），可直接在仪表盘上传 PDF。

### B. 本地 Python（无 Docker，已验证可跑）

```bash
# 复用方案A的隔离 venv（已含 reportlab/pdfplumber/fastapi/uvicorn/...）
cd spikes/mvp-scaffold/api
export PYTHONPATH=.
export DATABASE_URL="sqlite:///./propfin_local.db"
export UPLOAD_DIR="./uploads"
export AUTO_ACCEPT_THRESHOLD="0.95"
export REVIEW_THRESHOLD="0.80"
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
# 打开 http://localhost:8000
```

> 本机当前无 Docker / 本地 PG，上面这条本地路径是实际验证通过的运行方式。

---

## 测试

```bash
cd spikes/mvp-scaffold/api
PYTHONPATH=. DATABASE_URL="sqlite:///./test.db" \
  python -m pytest ../tests -q
# 期望：6 passed（已验证）

# 真实 HTTP 冒烟（需先起服务）：
python ../scripts/smoke_test.py
# 期望：SMOKE TEST OK
```

测试覆盖：建物业 → 上传 PDF（reportlab 现场造）→ 抽取匹配 → 去重标记 → 人工 accept → stats 一致。

---

## REST API 速览

| Method | Path | 说明 |
|--------|------|------|
| `GET`  | `/health` | 健康检查（docker healthcheck 用） |
| `POST` | `/api/properties` | 新增物业 |
| `GET`  | `/api/properties` | 物业列表 |
| `POST` | `/api/ingest` | 上传账单 PDF（multipart `file`），触发 AI 链路 |
| `GET`  | `/api/bills` | 账单列表（`?status=review&category=council` 过滤） |
| `POST` | `/api/bills/{id}/review` | 人工审核 `{action: accept\|reject}` |
| `GET`  | `/api/stats` | 仪表盘汇总（待审/重复/异常/总额/物业数） |

`/api/ingest` 返回完整抽取结果：`category, amount, due_date, gst, reference, property_id, confidence, status, is_duplicate, is_anomaly, needs_review`。

---

## 接入真实能力（升级路径）

MVP 用 **本地 OCR（pdfplumber，零 key 可跑）**。生产只需改配置：

1. **真实 OCR（扫描件/照片）**：在 `api/app/propfin/providers/azure_di.py` 实现 `AzureDIProvider`，
   设 `OCR_PROVIDER=azure`，并注入 `AZURE_DI_ENDPOINT` / `AZURE_DI_KEY`。
   接口已对齐 `OCRProvider` 抽象（`extract(path) -> str`）。
2. **LLM 抽取升级**：在 `bill_parser.py` 预留 `LLMBillParser`，把正则结果交给 GPT/Claude 二次校验，
   提升非结构化账单准确率（方案 A 报告已给出阈值建议）。
3. **数据库**：`DATABASE_URL` 指向 PostgreSQL（docker-compose 已配好），无需改代码。
4. **扩展到 8 Agent / Workflow**：当前 `processor.py` 即 `Email→…→Report` 链路的离线单文件版，
   接 Celery/Temporal + LangGraph 即升级为方案文档描述的完整 Multi-Agent 架构。

---

## 与方案 A / 设计文档的关系

- `spikes/core-ai-chain`：核心 AI 链路概念验证（30 样本 100% 准确率，已交付）
- `spikes/mvp-scaffold`（本目录）：把该链路跑进真实 API + DB + UI
- `docs/01~12`：完整企业级设计文档（PRD / 架构 / ER / Agent / Workflow / 路线图）

下一步建议：**C. UI 高保真原型**（Next.js 仪表盘），或直接接 **真实账单 + Azure DI key** 验证生产数字。
