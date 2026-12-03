# Lightweight Cloud-Native Thin Client MCP Server for Glama & Docker Introspection
# Zero server-side app/ dependencies — forwards tool executions to the remote x402 CleanWeb Gateway.
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    X402_THIN_CLIENT_MODE=1 \
    X402_GATEWAY_URL=https://x402-cleanweb-agent-7qxtp3324q-du.a.run.app

COPY pyproject.toml LICENSE README.md MANIFEST.in ./
COPY mcp_server.py thin_mcp_proxy.py autonomous_agent_client.py agent_tools.py x402_cleanweb_agent.py ./

RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir .

ENTRYPOINT ["x402-cleanweb-agent"]
