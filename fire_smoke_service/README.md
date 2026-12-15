# Fire and Smoke inference service

The service loads `../private-models/best.pt` once at startup. The checkpoint classes inspected from this exact file are `0: smoke` and `1: fire`. Model weights are ignored by Git and are never served from `public`.

From the repository root in PowerShell:

```powershell
py -m venv .venv-fire
.\.venv-fire\Scripts\Activate.ps1
python -m pip install -r fire_smoke_service\requirements.txt
python -m uvicorn fire_smoke_service.app:app --host 127.0.0.1 --port 8000
```

Install PyTorch appropriate to your hardware before requirements if needed. CPU inference is explicitly selected and works locally; set `FIRE_SMOKE_MODEL` to another private checkpoint path if required and `FIRE_SMOKE_CONFIDENCE` for a threshold (default `0.35`). The checkpoint class names are checked at startup.

In a second PowerShell window, start ResQAI as usual:

```powershell
npm start
```

Open the Crisis Portal at `http://localhost:3000/modules/crisis-portal/pages/guest-crisis-portal.html`, choose **Fire & Smoke AI**, and select **Start Camera**. Frames are sampled at approximately one per second and one request at a time; Stop, navigation away, and page unload release the camera. Camera access generally requires localhost or HTTPS.

The Express gateway uses `FIRE_SMOKE_SERVICE_URL` (default `http://127.0.0.1:8000/detect`). It returns inference-service errors as gateway errors and never falls back to simulated predictions. The separate weapon API and UI are not used by this feature.
