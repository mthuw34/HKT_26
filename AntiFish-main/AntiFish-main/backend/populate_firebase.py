"""
Populate Firebase with scam data and generate embeddings
"""
import sys
from datetime import datetime
from sentence_transformers import SentenceTransformer
import hashlib
from firebase_config import get_firestore_client
from fetch_scam_data import ScamDataFetcher

class ScamDatabasePopulator:
    """Populate Firebase with scam data"""
    
    def __init__(self):
        self.db = get_firestore_client()
        if not self.db:
            raise Exception("Failed to initialize Firestore client. Check Firebase credentials.")
        
        print("[EMBEDDING] Loading sentence transformer model...")
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        print("[EMBEDDING] Model loaded successfully")
    
    def generate_scam_id(self, content, scam_type):
        """Generate unique ID for scam based on content"""
        content_hash = hashlib.md5(f"{scam_type}:{content}".encode()).hexdigest()
        return content_hash[:16]
    
    def generate_embedding(self, text):
        """Generate embedding vector for text"""
        embedding = self.embedding_model.encode(text)
        return embedding.tolist()  # Convert numpy array to list for Firestore
    
    def populate_scam(self, scam_data):
        """Add a single scam to database with embedding"""
        try:
            # Generate unique ID
            scam_id = self.generate_scam_id(scam_data['content'], scam_data['type'])
            
            # Check if already exists
            doc_ref = self.db.collection('scams').document(scam_id)
            existing_doc = doc_ref.get()
            if existing_doc.exists:
                # Increment report count for duplicate scam
                existing_data = existing_doc.to_dict()
                current_count = existing_data.get('report_count', 1)
                doc_ref.update({
                    'report_count': current_count + 1,
                    'last_reported': datetime.now(),
                    'updated_at': datetime.now()
                })
                print(f"[UPDATE] Duplicate scam detected, report count now {current_count + 1}: {scam_data.get('title', '')[:50]}...")
                return True  # Still counts as a successful operation
            
            # Generate embedding
            text_for_embedding = f"{scam_data.get('title', '')} {scam_data['content']}"
            embedding = self.generate_embedding(text_for_embedding)
            
            # Prepare document
            scam_doc = {
                'scam_id': scam_id,
                'title': scam_data.get('title', 'Untitled'),
                'content': scam_data['content'],
                'type': scam_data['type'],  # email, text, call
                'source': scam_data.get('source', 'Unknown'),
                'category': scam_data.get('category', 'uncategorized'),
                'url': scam_data.get('url', ''),
                'embedding': embedding,  # 384-dimensional vector
                'embedding_model': 'all-MiniLM-L6-v2',
                'report_count': 1,  # Initial report count
                'first_reported': datetime.now(),
                'last_reported': datetime.now(),
                'published_date': scam_data.get('published_date', datetime.now().isoformat()),
                'created_at': datetime.now(),
                'updated_at': datetime.now(),
                'is_verified': True,  # Seed data is verified
                'severity': self._calculate_severity(scam_data),
                'keywords': self._extract_keywords(scam_data['content'])
            }
            
            # Add to Firestore
            doc_ref.set(scam_doc)
            print(f"[ADD] Added: {scam_data.get('title', '')[:60]}...")
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to add scam: {e}")
            return False
    
    def _calculate_severity(self, scam_data):
        """Calculate severity score (1-10) based on scam characteristics"""
        severity = 5  # Base severity
        
        content_lower = scam_data['content'].lower()
        
        # High urgency indicators
        urgent_words = ['urgent', 'immediate', 'now', 'today', 'asap', '24 hours', 'expires']
        severity += sum(1 for word in urgent_words if word in content_lower)
        
        # Threat indicators
        threat_words = ['suspended', 'locked', 'arrest', 'legal action', 'lawsuit', 'penalty']
        severity += sum(1.5 for word in threat_words if word in content_lower)
        
        # Financial indicators
        financial_words = ['payment', 'credit card', 'bank account', 'social security', 'wire transfer']
        severity += sum(1 for word in financial_words if word in content_lower)
        
        # Cap at 10
        return min(int(severity), 10)
    
    def _extract_keywords(self, content):
        """Extract relevant keywords from content"""
        # Common scam-related keywords
        keyword_list = [
            'suspended', 'verify', 'urgent', 'click here', 'account', 
            'password', 'security', 'update', 'payment', 'refund',
            'winner', 'prize', 'gift card', 'wire transfer', 'IRS',
            'social security', 'arrest', 'legal action', 'suspended',
            'bitcoin', 'cryptocurrency', 'investment'
        ]
        
        content_lower = content.lower()
        found_keywords = [kw for kw in keyword_list if kw in content_lower]
        return found_keywords[:10]  # Limit to top 10
    
    def populate_all_scams(self, scams_data):
        """Populate database with all scams"""
        success_count = 0
        total = len(scams_data)
        
        print(f"\n[POPULATE] Starting to populate {total} scams...")
        
        for i, scam in enumerate(scams_data, 1):
            print(f"[{i}/{total}] ", end='')
            if self.populate_scam(scam):
                success_count += 1
        
        print(f"\n[COMPLETE] Successfully added {success_count}/{total} scams to database")
        return success_count
    
    def create_initial_stats(self):
        """Create initial database statistics"""
        try:
            stats_ref = self.db.collection('stats').document('overview')
            stats_ref.set({
                'total_scams': 0,
                'total_reports': 0,
                'scams_by_type': {
                    'email': 0,
                    'text': 0,
                    'call': 0
                },
                'last_updated': datetime.now(),
                'created_at': datetime.now()
            })
            print("[STATS] Created initial statistics document")
        except Exception as e:
            print(f"[ERROR] Failed to create stats: {e}")
    
    def update_stats(self):
        """Update database statistics"""
        try:
            # Count scams by type
            scams_ref = self.db.collection('scams')
            
            total_scams = len(list(scams_ref.stream()))
            
            email_count = len(list(scams_ref.where('type', '==', 'email').stream()))
            text_count = len(list(scams_ref.where('type', '==', 'text').stream()))
            call_count = len(list(scams_ref.where('type', '==', 'call').stream()))
            
            # Update stats
            stats_ref = self.db.collection('stats').document('overview')
            stats_ref.update({
                'total_scams': total_scams,
                'scams_by_type': {
                    'email': email_count,
                    'text': text_count,
                    'call': call_count
                },
                'last_updated': datetime.now()
            })
            
            print(f"[STATS] Updated: {total_scams} total scams (Email: {email_count}, Text: {text_count}, Call: {call_count})")
            
        except Exception as e:
            print(f"[ERROR] Failed to update stats: {e}")


def main():
    """Main function to fetch and populate scam data"""
    print("=" * 60)
    print("SCAM DATABASE POPULATION SCRIPT")
    print("=" * 60)
    
    # Step 1: Fetch scam data
    print("\n[STEP 1] Loading synthetic scam examples...")
    fetcher = ScamDataFetcher()
    fetcher.add_phishing_examples(limit=20)
    fetcher.add_common_scam_examples()
    
    scams = fetcher.get_all_scams()
    fetcher.save_to_json('scam_data.json')
    
    # Step 2: Initialize Firebase and populate
    print("\n[STEP 2] Initializing Firebase and generating embeddings...")
    try:
        populator = ScamDatabasePopulator()
        
        # Create initial stats
        populator.create_initial_stats()
        
        # Populate scams
        success_count = populator.populate_all_scams(scams)
        
        # Update statistics
        if success_count > 0:
            populator.update_stats()
        
        print("\n" + "=" * 60)
        print(f"POPULATION COMPLETE: {success_count} scams added to database")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n[FATAL ERROR] {e}")
        print("\nMake sure you have:")
        print("1. Created a Firebase project")
        print("2. Downloaded service account key")
        print("3. Added FIREBASE_SERVICE_ACCOUNT_KEY to .env file")
        sys.exit(1)


if __name__ == "__main__":
    main()
