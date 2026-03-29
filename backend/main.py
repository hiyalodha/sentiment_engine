from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from processor import analyze_intelligence

app = FastAPI(title="NeuralSentix API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class TextRequest(BaseModel):
    text: str

@app.get("/")
def home():
    return {"status": "NeuralSentix API is live", "version": "2.0"}

@app.post("/analyze")
def analyze(request: TextRequest):
    return analyze_intelligence(request.text)