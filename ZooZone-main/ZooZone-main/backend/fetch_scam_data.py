"""
Trình tạo dữ liệu lừa đảo mẫu mô phỏng
"""
from datetime import datetime
import json

class ScamDataFetcher:
    """Tạo dữ liệu lừa đảo mẫu dựa trên các kịch bản thực tế."""
    
    def __init__(self):
        self.scams = []
    
    def add_phishing_examples(self, limit=100):
        """
        Thêm các ví dụ email lừa đảo mẫu dựa trên kịch bản thực tế.
        """
        print("[Phishing] Adding synthetic phishing examples...")
        
        phishing_examples = [
            {
               'source': 'Synthetic Data',
                'title': 'PayPal Account Verification Required',
                'content': 'Your PayPal account has been limited. Click here to verify your identity and restore full access. Failure to respond within 24 hours will result in permanent suspension.',
                'type': 'email',
                'url': 'http://paypa1-secure.com/verify',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Amazon Prime Membership Issue',
                'content': 'We were unable to process your Amazon Prime payment. Please update your billing information immediately to avoid service interruption.',
                'type': 'email',
                'url': 'http://amazon-billing.net/update',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Apple ID Security Alert',
                'content': 'Your Apple ID has been used to sign in to iCloud on a new device. If this was not you, please verify your account immediately.',
                'type': 'email',
                'url': 'http://appleid-verify.com/secure',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Microsoft Account Unusual Activity',
                'content': 'We detected unusual sign-in activity on your Microsoft account. Review recent activity and secure your account now.',
                'type': 'email',
                'url': 'http://microsoft-security.net/review',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Wells Fargo Security Center',
                'content': 'Your online banking access has been temporarily suspended for security reasons. Please verify your identity to restore access.',
                'type': 'email',
                'url': 'http://wellsfargo-secure.com/verify',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Chase Bank Fraud Alert',
                'content': 'We detected fraudulent charges on your Chase credit card. Click here to review transactions and confirm your identity.',
                'type': 'email',
                'url': 'http://chase-fraud.net/alert',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Google Account Recovery',
                'content': 'Someone tried to access your Google account. If this wasn\'t you, secure your account immediately by clicking here.',
                'type': 'email',
                'url': 'http://google-recovery.com/secure',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'Dropbox Storage Full',
                'content': 'Your Dropbox storage is full. Upgrade now to continue syncing your files. Limited time offer: 50% off premium plans.',
                'type': 'email',
                'url': 'http://dropbox-upgrade.net',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'LinkedIn Connection Request',
                'content': 'You have 5 new connection requests on LinkedIn. View your pending invitations and expand your professional network.',
                'type': 'email',
                'url': 'http://linkedin-invites.com/view',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Synthetic Data',
                'title': 'DocuSign Document Awaiting Signature',
                'content': 'You have an important document waiting for your signature. Please review and sign before it expires in 24 hours.',
                'type': 'email',
                'url': 'http://docusign-review.com/doc',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            }
        ]
        
        self.scams.extend(phishing_examples[:limit])
        print(f"[Phishing] Added {len(phishing_examples[:limit])} synthetic phishing examples")
        return len(phishing_examples[:limit])
    
    def add_common_scam_examples(self):
        """
        Thêm các kịch bản lừa đảo thường gặp.
        """
        print("[Common Scams] Adding known scam patterns...")
        
        common_scams = [
            # Lừa đảo qua Email
            {
                'source': 'Manual',
                'title': 'IRS Tax Refund Notification',
                'content': 'You are eligible for a tax refund of $1,247. Please click here to claim your refund. You must respond within 72 hours or the refund will be forfeited.',
                'type': 'email',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Netflix Payment Failed',
                'content': 'Your Netflix subscription payment has failed. Please update your payment information within 24 hours to avoid account suspension.',
                'type': 'email',
                'category': 'subscription_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Bank Account Security Alert',
                'content': 'We detected unusual activity on your account. Please verify your identity by clicking this link and entering your account credentials.',
                'type': 'email',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Lừa đảo qua tin nhắn SMS
            {
                'source': 'Manual',
                'title': 'Package Delivery Failure',
                'content': 'USPS: Your package delivery has failed. Confirm your address here: [link] to reschedule delivery.',
                'type': 'text',
                'category': 'smishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Suspicious Activity Alert',
                'content': 'Your bank account has been locked due to suspicious activity. Call 1-800-XXX-XXXX immediately to unlock.',
                'type': 'text',
                'category': 'bank_fraud',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'COVID-19 Test Results',
                'content': 'Your COVID test results are ready. Click here to view: [suspicious_link]',
                'type': 'text',
                'category': 'health_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Lừa đảo qua cuộc gọi điện thoại
            {
                'source': 'Manual',
                'title': 'IRS Collections Call',
                'content': 'Caller claims to be from IRS saying you owe back taxes. Threatens arrest unless immediate payment via gift cards or wire transfer. Says you have outstanding warrant.',
                'type': 'call',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Social Security Suspension',
                'content': 'Automated message saying your Social Security number has been suspended due to suspicious activity. Press 1 to speak with agent or face legal action.',
                'type': 'call',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Tech Support Scam',
                'content': 'Caller from Microsoft/Apple says your computer has virus. Asks for remote access to fix it. Demands payment for fake security software.',
                'type': 'call',
                'category': 'tech_support',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Grandparent Scam',
                'content': 'Caller pretends to be grandchild in trouble (arrested, in accident) needs money urgently. Says not to tell parents. Asks for wire transfer or gift cards.',
                'type': 'call',
                'category': 'family_emergency',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Lottery/Prize Winner',
                'content': 'Congratulations! You won a prize/lottery. Must pay taxes or fees upfront to claim winnings. Needs bank account or credit card information.',
                'type': 'call',
                'category': 'prize_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Lừa đảo tiền mã hóa
            {
                'source': 'Manual',
                'title': 'Crypto Investment Opportunity',
                'content': 'Exclusive investment opportunity in new cryptocurrency. Guaranteed 500% returns in 30 days. Limited spots available. Send Bitcoin to secure your position.',
                'type': 'email',
                'category': 'investment_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Crypto Wallet Verification',
                'content': 'Your crypto wallet requires verification. Click here and enter your recovery phrase to maintain access to your funds.',
                'type': 'email',
                'category': 'crypto_phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Các mẫu lừa đảo Email bổ sung
            {
                'source': 'Manual',
                'title': 'Venmo Security Warning',
                'content': 'Your Venmo account has been compromised. Verify your identity now to prevent unauthorized transactions. Click to secure account.',
                'type': 'email',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Zelle Payment Received',
                'content': 'You received $850 via Zelle. Click here to accept the payment into your account. Payment will expire in 48 hours.',
                'type': 'email',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Microsoft Office 365 Expiration',
                'content': 'Your Microsoft Office 365 subscription expires today. Renew now to avoid losing access to all your documents and emails.',
                'type': 'email',
                'category': 'subscription_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Facebook Account Disabled',
                'content': 'Your Facebook account has been disabled due to Terms of Service violation. Appeal this decision within 24 hours or lose your account permanently.',
                'type': 'email',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Instagram Verification Badge',
                'content': 'Congratulations! Your account has been selected for Instagram verification. Complete the verification process to receive your blue checkmark.',
                'type': 'email',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'UPS Package Customs Fees',
                'content': 'Your international UPS package is held at customs. Pay $4.99 customs fee to release your delivery. Track package: [suspicious link]',
                'type': 'email',
                'category': 'delivery_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'FedEx Delivery Exception',
                'content': 'FedEx attempted delivery 3 times. Your package will be returned to sender unless you update delivery instructions immediately.',
                'type': 'email',
                'category': 'delivery_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'DHL Express Shipping Notice',
                'content': 'Your DHL Express shipment requires additional information. Provide details within 24 hours or package will be destroyed.',
                'type': 'email',
                'category': 'delivery_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Student Loan Forgiveness Program',
                'content': 'You qualify for Biden Student Loan Forgiveness. Apply now to have your entire balance erased. Limited time offer, act today!',
                'type': 'email',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'COVID Stimulus Check',
                'content': 'You are eligible for an unclaimed COVID stimulus payment of $1,400. Click here to claim your money before deadline.',
                'type': 'email',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Spotify Premium Expired',
                'content': 'Your Spotify Premium has expired. Update payment method to continue enjoying ad-free music. Click here to renew.',
                'type': 'email',
                'category': 'subscription_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Hulu Account Suspended',
                'content': 'We were unable to process your Hulu payment. Your account will be permanently deleted in 48 hours unless you update billing.',
                'type': 'email',
                'category': 'subscription_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'IRS Tax Audit Notice',
                'content': 'URGENT: Your tax return has been selected for audit. Respond immediately with requested documents or face penalties up to $50,000.',
                'type': 'email',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Các mẫu lừa đảo tin nhắn SMS bổ sung
            {
                'source': 'Manual',
                'title': 'Free Gift Card Offer',
                'content': 'Congrats! You won a $500 Walmart gift card. Claim here: [link]. Limited time only!',
                'type': 'text',
                'category': 'prize_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Unpaid Toll Fee',
                'content': 'You have an unpaid toll from E-ZPass. Pay $2.17 now to avoid $75 late fee: [link]',
                'type': 'text',
                'category': 'smishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Bank Account Verification',
                'content': 'Bank of America: Your account will be suspended. Verify your identity here: [link] or call 1-800-XXX-XXXX',
                'type': 'text',
                'category': 'bank_fraud',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Apple Pay Suspended',
                'content': 'Your Apple Pay has been temporarily suspended. Reactivate now: [link]',
                'type': 'text',
                'category': 'smishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Amazon Package Stolen',
                'content': 'Amazon: Your package was stolen. File claim for refund: [link]. Must respond within 24hrs.',
                'type': 'text',
                'category': 'smishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Credit Card Fraud Alert',
                'content': 'FRAUD ALERT: $499.99 charged to your card at Best Buy. If not you, click here immediately: [link]',
                'type': 'text',
                'category': 'bank_fraud',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Jury Duty Missed',
                'content': 'You missed mandatory jury duty. Pay $500 fine now or face arrest warrant: [link]',
                'type': 'text',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'DMV License Suspension',
                'content': 'DMV: Your drivers license will be suspended. Pay outstanding fines: [link]',
                'type': 'text',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Phone Bill Overdue',
                'content': 'Verizon: Your bill of $289 is overdue. Service will be disconnected in 24 hours. Pay now: [link]',
                'type': 'text',
                'category': 'smishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Package Redelivery Fee',
                'content': 'USPS: Failed delivery attempt. Pay $1.99 redelivery fee: [link]',
                'type': 'text',
                'category': 'delivery_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            
            # Các mẫu lừa đảo cuộc gọi bổ sung
            {
                'source': 'Manual',
                'title': 'Medicare Benefits Scam',
                'content': 'Caller claims to be from Medicare saying benefits will be cut unless you verify Social Security number and Medicare number immediately.',
                'type': 'call',
                'category': 'government_impersonation',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Car Warranty Expiration',
                'content': 'Recorded message about your car\'s extended warranty expiring soon. Press 1 to speak with agent about renewing coverage.',
                'type': 'call',
                'category': 'warranty_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Amazon Account Charge',
                'content': 'Automated call saying $799 charged to your Amazon account for iPhone. Press 1 to dispute the charge or speak with representative.',
                'type': 'call',
                'category': 'tech_support',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Publisher Clearing House Winner',
                'content': 'You won $2.5 million from Publishers Clearing House! Must pay processing fee of $500 via gift cards to claim prize.',
                'type': 'call',
                'category': 'prize_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Utility Company Disconnection',
                'content': 'Caller from power company says account is past due. Electric will be shut off in 30 minutes unless you pay immediately over phone.',
                'type': 'call',
                'category': 'utility_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Insurance Rate Reduction',
                'content': 'Call about lowering your insurance rates. Asks for policy number and personal information to provide quote.',
                'type': 'call',
                'category': 'phishing',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Charity Donation Request',
                'content': 'Caller from fake charity (police/firefighters) asking for donations. Pressures for immediate payment via gift card or wire.',
                'type': 'call',
                'category': 'charity_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Debt Collection Threat',
                'content': 'Aggressive caller claims you owe old debt. Threatens lawsuit and wage garnishment unless you pay immediately. Won\'t provide written validation.',
                'type': 'call',
                'category': 'debt_collection_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Fake Job Offer',
                'content': 'Caller offers work-from-home job with high pay. Asks for bank account for direct deposit setup and Social Security number for background check.',
                'type': 'call',
                'category': 'employment_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Credit Card Interest Rate',
                'content': 'Recorded message about lowering credit card interest rate. Asks for card number and security code to process.',
                'type': 'call',
                'category': 'bank_fraud',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Computer Refund Scam',
                'content': 'Caller says you\'re owed refund for computer service. Needs remote access to process refund. Actually installs malware or drains bank account.',
                'type': 'call',
                'category': 'tech_support',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Romantic Scam Follow-up',
                'content': 'Caller claiming to be military stationed overseas needs money for emergency. Built relationship online first before asking for money.',
                'type': 'call',
                'category': 'romance_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            },
            {
                'source': 'Manual',
                'title': 'Investment Seminar Invitation',
                'content': 'High-pressure call about exclusive investment opportunity. Promises guaranteed returns. Wants you to attend free seminar or invest immediately.',
                'type': 'call',
                'category': 'investment_scam',
                'published_date': datetime.now().isoformat(),
                'fetched_date': datetime.now().isoformat()
            }
        ]
        
        self.scams.extend(common_scams)
        print(f"[Common Scams] Added {len(common_scams)} known scam patterns")
        return len(common_scams)
    
    def get_all_scams(self):
        """Trả về toàn bộ danh sách vụ lừa đảo đã tạo."""
        return self.scams
    
    def save_to_json(self, filename='scam_data.json'):
        """Lưu danh sách vụ lừa đảo ra tệp JSON."""
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(self.scams, f, indent=2, ensure_ascii=False)
        print(f"[SAVE] Saved {len(self.scams)} scams to {filename}")


def main():
    """Tạo tập dữ liệu lừa đảo mẫu."""
    fetcher = ScamDataFetcher()
    
    # Tạo các mẫu lừa đảo mô phỏng
    phish_count = fetcher.add_phishing_examples(limit=10)
    common_count = fetcher.add_common_scam_examples()
    
    total = phish_count + common_count
    print(f"\n[SUMMARY] Total scams generated: {total}")
    
    # Lưu ra tệp JSON
    fetcher.save_to_json('scam_data.json')
    
    return fetcher.get_all_scams()


if __name__ == "__main__":
    scams = main()
    print(f"\nSample scam:")
    if scams:
        print(json.dumps(scams[0], indent=2))
