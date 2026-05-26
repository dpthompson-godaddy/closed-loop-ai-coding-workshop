# Tests

Write tests here using pytest.

```bash
uv run pytest    # run all tests
```

Name test files `test_*.py`. Example:

```python
def test_normalizes_severity():
    # What should "CRITICAL" vs "P1" vs "" map to?
    # Your decision — encode it here.
    pass

def test_handles_duplicate_incidents():
    # INC-001 and INC-012 are the same incident.
    # What should happen?
    pass
```

For testing FastAPI endpoints, use `httpx` with the ASGI test client:

```python
from fastapi.testclient import TestClient
from server import app

client = TestClient(app)

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
```
