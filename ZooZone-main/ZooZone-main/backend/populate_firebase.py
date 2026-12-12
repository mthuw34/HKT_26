"""
Nạp dữ liệu lừa đảo mẫu và tạo vector nhúng (embedding) vào Firebase Firestore
"""
import sys
from datetime import datetime
from sentence_transformers import SentenceTransformer
import hashlib
from firebase_config import get_firestore_client
from fetch_scam_data import ScamDataFetcher

class ScamDatabasePopulator:
    """Nạp dữ liệu lừa đảo vào Firebase Firestore."""
    
    def __init__(self):
        self.db = get_firestore_client()
        if not self.db:
            raise Exception("Failed to initialize Firestore client. Check Firebase credentials.")
        
        print("[EMBEDDING] Loading sentence transformer model...")
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        print("[EMBEDDING] Model loaded successfully")
    
    def generate_scam_id(self, content, scam_type):
        """Tạo mã định danh duy nhất cho vụ lừa đảo dựa trên nội dung."""
        content_hash = hashlib.md5(f"{scam_type}:{content}".encode()).hexdigest()
        return content_hash[:16]
    
    def generate_embedding(self, text):
        """Tạo vector nhúng (embedding) cho văn bản."""
        embedding = self.embedding_model.encode(text)
        return embedding.tolist()  # Chuyển mảng numpy sang danh sách để lưu vào Firestore
    
    def populate_scam(self, scam_data):
        """Thêm một vụ lừa đảo kèm vector nhúng vào cơ sở dữ liệu."""
        try:
            # Tạo mã định danh duy nhất
            scam_id = self.generate_scam_id(scam_data['content'], scam_data['type'])
            
            # Kiểm tra xem bản ghi đã tồn tại hay chưa
            doc_ref = self.db.collection('scams').document(scam_id)
            existing_doc = doc_ref.get()
            if existing_doc.exists:
                # Tăng số lượt báo cáo nếu phát hiện vụ lừa đảo trùng lặp
                existing_data = existing_doc.to_dict()
                current_count = existing_data.get('report_count', 1)
                doc_ref.update({
                    'report_count': current_count + 1,
                    'last_reported': datetime.now(),
                    'updated_at': datetime.now()
                })
                print(f"[UPDATE] Duplicate scam detected, report count now {current_count + 1}: {scam_data.get('title', '')[:50]}...")
                return True  # Vẫn tính là thao tác thành công
            
            # Tạo vector nhúng
            text_for_embedding = f"{scam_data.get('title', '')} {scam_data['content']}"
            embedding = self.generate_embedding(text_for_embedding)
            
            # Chuẩn bị tài liệu lưu trữ
            scam_doc = {
                'scam_id': scam_id,
                'title': scam_data.get('title', 'Untitled'),
                'content': scam_data['content'],
                'type': scam_data['type'],  # Loại: email, text, call
                'source': scam_data.get('source', 'Unknown'),
                'category': scam_data.get('category', 'uncategorized'),
                'url': scam_data.get('url', ''),
                'embedding': embedding,  # Vector 384 chiều
                'embedding_model': 'all-MiniLM-L6-v2',
                'report_count': 1,  # Số lượt báo cáo ban đầu
                'first_reported': datetime.now(),
                'last_reported': datetime.now(),
                'published_date': scam_data.get('published_date', datetime.now().isoformat()),
                'created_at': datetime.now(),
                'updated_at': datetime.now(),
                'is_verified': True,  # Dữ liệu mẫu mặc định đã xác minh
                'severity': self._calculate_severity(scam_data),
                'keywords': self._extract_keywords(scam_data['content'])
            }
            
            # Lưu vào Firestore
            doc_ref.set(scam_doc)
            print(f"[ADD] Added: {scam_data.get('title', '')[:60]}...")
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to add scam: {e}")
            return False
    
    def _calculate_severity(self, scam_data):
        """Tính điểm mức độ nghiêm trọng (1-10) dựa trên đặc điểm vụ lừa đảo."""
        severity = 5  # Mức độ cơ bản
        
        content_lower = scam_data['content'].lower()
        
        # Dấu hiệu thúc giục khẩn cấp
        urgent_words = ['urgent', 'immediate', 'now', 'today', 'asap', '24 hours', 'expires']
        severity += sum(1 for word in urgent_words if word in content_lower)
        
        # Dấu hiệu đe dọa
        threat_words = ['suspended', 'locked', 'arrest', 'legal action', 'lawsuit', 'penalty']
        severity += sum(1.5 for word in threat_words if word in content_lower)
        
        # Dấu hiệu liên quan đến tài chính
        financial_words = ['payment', 'credit card', 'bank account', 'social security', 'wire transfer']
        severity += sum(1 for word in financial_words if word in content_lower)
        
        # Giới hạn tối đa là 10
        return min(int(severity), 10)
    
    def _extract_keywords(self, content):
        """Trích xuất các từ khóa liên quan từ nội dung."""
        # Các từ khóa lừa đảo phổ biến
        keyword_list = [
            'suspended', 'verify', 'urgent', 'click here', 'account', 
            'password', 'security', 'update', 'payment', 'refund',
            'winner', 'prize', 'gift card', 'wire transfer', 'IRS',
            'social security', 'arrest', 'legal action', 'suspended',
            'bitcoin', 'cryptocurrency', 'investment'
        ]
        
        content_lower = content.lower()
        found_keywords = [kw for kw in keyword_list if kw in content_lower]
        return found_keywords[:10]  # Giới hạn tối đa 10 từ khóa
    
    def populate_all_scams(self, scams_data):
        """Nạp toàn bộ danh sách vụ lừa đảo vào cơ sở dữ liệu."""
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
        """Khởi tạo bản ghi thống kê ban đầu trong cơ sở dữ liệu."""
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
        """Cập nhật số liệu thống kê trong cơ sở dữ liệu."""
        try:
            # Đếm số vụ lừa đảo theo từng loại
            scams_ref = self.db.collection('scams')
            
            total_scams = len(list(scams_ref.stream()))
            
            email_count = len(list(scams_ref.where('type', '==', 'email').stream()))
            text_count = len(list(scams_ref.where('type', '==', 'text').stream()))
            call_count = len(list(scams_ref.where('type', '==', 'call').stream()))
            
            # Cập nhật tài liệu thống kê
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
    """Hàm chính tải và nạp dữ liệu lừa đảo mẫu."""
    print("=" * 60)
    print("SCAM DATABASE POPULATION SCRIPT")
    print("=" * 60)
    
    # Bước 1: Tạo dữ liệu lừa đảo mẫu
    print("\n[STEP 1] Loading synthetic scam examples...")
    fetcher = ScamDataFetcher()
    fetcher.add_phishing_examples(limit=20)
    fetcher.add_common_scam_examples()
    
    scams = fetcher.get_all_scams()
    fetcher.save_to_json('scam_data.json')
    
    # Bước 2: Khởi tạo Firebase và nạp dữ liệu
    print("\n[STEP 2] Initializing Firebase and generating embeddings...")
    try:
        populator = ScamDatabasePopulator()
        
        # Khởi tạo thống kê ban đầu
        populator.create_initial_stats()
        
        # Nạp danh sách vụ lừa đảo
        success_count = populator.populate_all_scams(scams)
        
        # Cập nhật lại số liệu thống kê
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
