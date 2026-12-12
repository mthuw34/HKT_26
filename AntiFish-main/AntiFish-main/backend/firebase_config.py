import os
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv
import json

load_dotenv()

# Initialize Firebase
def initialize_firebase():
    """Initialize Firebase Admin SDK"""
    if not firebase_admin._apps:
        # Check if service account key path is provided
        service_account_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_KEY")
        
        if service_account_path and os.path.exists(service_account_path):
            cred = credentials.Certificate(service_account_path)
            firebase_admin.initialize_app(cred)
            print("[FIREBASE] Initialized with service account key")
        else:
            # Try to use service account JSON from environment variable
            service_account_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
            if service_account_json:
                try:
                    service_account_dict = json.loads(service_account_json)
                    cred = credentials.Certificate(service_account_dict)
                    firebase_admin.initialize_app(cred)
                    print("[FIREBASE] Initialized with service account JSON")
                except Exception as e:
                    print(f"[FIREBASE] Error parsing service account JSON: {e}")
                    return None
            else:
                print("[FIREBASE] WARNING: No Firebase credentials found")
                return None
    
    return firestore.client()

# Get Firestore client
def get_firestore_client():
    """Get Firestore client instance"""
    try:
        if not firebase_admin._apps:
            return initialize_firebase()
        return firestore.client()
    except Exception as e:
        print(f"[FIREBASE] Error getting Firestore client: {e}")
        return None
