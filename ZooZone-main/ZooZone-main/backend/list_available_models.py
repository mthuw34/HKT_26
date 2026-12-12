"""
Liệt kê tất cả các mô hình Gemini/Gemma khả dụng theo API key
"""
import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY)

print("=" * 80)
print("AVAILABLE MODELS")
print("=" * 80)

for model in client.models.list():
    print(f"\nModel: {model.name}")
    if hasattr(model, 'supported_generation_methods'):
        print(f"  Supported methods: {model.supported_generation_methods}")
    if hasattr(model, 'description'):
        print(f"  Description: {model.description}")
