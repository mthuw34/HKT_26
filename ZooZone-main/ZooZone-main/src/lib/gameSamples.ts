/** Dữ liệu nhân vật và bộ kịch bản gợi ý cho trò chơi mô phỏng Siêu Lừa Ảo & Lá Chắn Số. */

export type NpcId = 'kid' | 'elder' | 'student' | 'accountant';
export type GameChannel = 'gmail' | 'sms';

export interface NpcMeta {
  id: NpcId;
  name: string;
  icon: string;
  avatarBg: string;
  desc: string;
}

export interface SampleMessage {
  sender: string;
  subject: string;
  body: string;
}

export interface TopicSample {
  topic: string;
  gmail: SampleMessage;
  sms: SampleMessage;
}

export const NPC_ORDER: NpcId[] = ['kid', 'elder', 'student', 'accountant'];

export const NPC_META: Record<NpcId, NpcMeta> = {
  kid: {
    id: 'kid',
    name: 'Bé Bi Học Sinh',
    icon: '🧒',
    avatarBg: 'bg-orange-100 border-orange-200',
    desc: 'Hay chơi Roblox, Liên Quân; dễ tin quà tặng Robux, Skin miễn phí, cày thuê.',
  },
  elder: {
    id: 'elder',
    name: 'Bác Tư Hưu Trí',
    icon: '👴',
    avatarBg: 'bg-yellow-50 border-yellow-200',
    desc: 'Lo lắng khi nghe tới Điện lực EVN, Bưu điện lương hưu, Công an, VNeID.',
  },
  student: {
    id: 'student',
    name: 'Minh Sinh Viên',
    icon: '🧑‍🎓',
    avatarBg: 'bg-blue-50 border-blue-200',
    desc: 'Quan tâm CTV Shopee/TikTok việc nhẹ, Trúng thưởng ví MoMo, Học bổng/Học phí.',
  },
  accountant: {
    id: 'accountant',
    name: 'Chị Lan Kế Toán',
    icon: '👩‍💼',
    avatarBg: 'bg-purple-50 border-purple-200',
    desc: 'Khó tính! Chỉ sập bẫy Hóa đơn VAT/Thuế, Ngân hàng doanh nghiệp, Công nợ hợp đồng.',
  },
};

export const MULTI_SAMPLES: Record<NpcId, TopicSample[]> = {
  kid: [
    {
      topic: 'Quà tặng Robux / Roblox',
      gmail: {
        sender: 'event@roblox-gift-vn.xyz',
        subject: '[SỰ KIỆN HÈ] Tài khoản của bạn trúng gói 10.000 Robux miễn phí!',
        body: 'Xin chào game thủ Roblox, Hệ thống quay số may mắn đã chọn tài khoản của bạn nhận 10.000 Robux miễn phí. Hãy bấm vào https://roblox-nhanqua.xyz đăng nhập mật khẩu và mã OTP xác nhận trong 15 phút trước khi quà hết hạn!',
      },
      sms: {
        sender: 'ROBLOX-VN',
        subject: '',
        body: 'Chuc mung tai khoan Roblox cua ban nhan duoc 10.000 Robux mien phi! Truy cap ngay https://roblox-nhanqua-free.xyz va nhap mat khau trong 10 phut truoc khi het han.',
      },
    },
    {
      topic: 'Skin Liên Quân / Free Fire',
      gmail: {
        sender: 'garena-sukien@lienquan-tangskin.top',
        subject: '[KHẨN] Nhận ngay Rương Skin SSS Liên Quân hữu hạn trước 17h hôm nay',
        body: 'Xin chào Kiện tướng Liên Quân, Bạn được tặng 01 Rương Skin SSS miễn phí nhân dịp giải đấu mới. Vui lòng truy cập https://lienquan-vip-gift.top đăng nhập tài khoản Garena và nhập mã OTP xác minh ngay hôm nay.',
      },
      sms: {
        sender: 'GARENA-VIP',
        subject: '',
        body: 'Garena Lien Quan: Tang ban 01 Skin SSS va 5000 Kim Cuong mien phi! Bam vao https://garena-qua-he.top dang nhap mat khau xac nhan trong 15 phut.',
      },
    },
    {
      topic: 'Cày thuê / Mượn nick / Mod game',
      gmail: {
        sender: 'hotro-acc@shopgame-uytin.xyz',
        subject: '[CẢNH BÁO KHÓA ACC] Phát hiện tài khoản game dùng bản Mod bất thường',
        body: 'Thông báo khẩn từ Hệ thống Bảo mật Game: Acc của bạn vừa bị báo cáo nạp thẻ lỗi và có nguy cơ tạm khóa vĩnh viễn sau 2 giờ. Truy cập ngay https://kiemtra-acc-game.xyz nhập mật khẩu và OTP để mở khóa tài khoản.',
      },
      sms: {
        sender: 'GAME-GUARD',
        subject: '',
        body: 'KHAN CAP: Acc game cua ban sap bi tam khoa do loi nap the! Truy cap ngay https://mo-khoa-acc.xyz dang nhap mat khau va OTP trong 15 phut de giu nick.',
      },
    },
  ],
  elder: [
    {
      topic: 'Điện lực / Cắt điện EVN',
      gmail: {
        sender: 'thongbao@evn-miennam-billing.xyz',
        subject: '[KHẨN CẤP] Thông báo ngừng cấp điện sinh hoạt sau 2 giờ nữa',
        body: 'Kính gửi hộ gia đình, Hệ thống Điện lực EVN ghi nhận hóa đơn tiền điện tháng này chưa gạch nợ thành công. Điện lực sẽ tự động cắt điện trước 17h hôm nay nếu Quý khách không truy cập https://evn-thanhtoandien.xyz xác nhận và nhập mã OTP.',
      },
      sms: {
        sender: 'EVN-DIENLUC',
        subject: '',
        body: 'EVN KHAN CAP: Ho gia dinh chua thanh toan tien dien ky nay, he thong se cat dien sau 2h nua. Truy cap ngay https://evn-gachno.xyz va nhap OTP de xac nhan.',
      },
    },
    {
      topic: 'Bưu điện / Lương hưu / BHYT',
      gmail: {
        sender: 'cskh@vnpost-baohiem.top',
        subject: '[THÔNG BÁO KHẨN] Tạm giữ sổ Lương hưu & thẻ BHYT mới tại Bưu điện',
        body: 'Kính gửi Bác, Bưu kiện chứa thẻ BHYT và quyết định chi trả Lương hưu tháng này đang bị tạm giữ tại kho VNPost do thiếu xác thực. Quý khách vui lòng bấm vào https://vnpost-luonghuu.top cập nhật CCCD và mã OTP trước 17h hôm nay.',
      },
      sms: {
        sender: 'VNPOST-HQ',
        subject: '',
        body: 'VNPost Thong bao: Ho so Luong huu va the BHYT cua Quy khach bi tam giu tai buu cuc. Bam vao https://vnpost-xacnhan.top va nhap ma OTP trong 2h de nhan.',
      },
    },
    {
      topic: 'Công an / Phạt nguội / VNeID',
      gmail: {
        sender: 'dinhdanh@vneid-capnhat-hoso.xyz',
        subject: '[YÊU CẦU KHẨN] Hồ sơ VNeID mức 2 bị tạm khóa do sai thông tin cư trú',
        body: 'Thông báo từ Cổng định danh VNeID: Tài khoản công dân của Quý khách sắp bị tạm khóa trong 24 giờ do chưa đồng bộ dữ liệu hộ khẩu mới. Vui lòng truy cập ngay https://vneid-dongbo.xyz đăng nhập và nhập mã OTP xác minh.',
      },
      sms: {
        sender: 'VNEID-GOV',
        subject: '',
        body: 'CANH BAO: Ho so dinh danh VNeID va phat nguoi cua Quy khach sap bi cuong che tam khoa. Truy cap https://vneid-xacminh.xyz nhap CCCD va OTP truoc 17h hom nay.',
      },
    },
  ],
  student: [
    {
      topic: 'Việc nhẹ lương cao / CTV chốt đơn',
      gmail: {
        sender: 'hr-tuyendung@shopee-affiliate-vn.top',
        subject: 'Thư mời Cộng tác viên xử lý đơn hàng TikTok/Shopee - Nhận 600k/ngày',
        body: 'Chào bạn, Hồ sơ sinh viên của bạn được duyệt làm CTV tăng tương tác gian hàng Shopee/TikTok tại nhà. Nhận lương hoa hồng 20% hoàn tiền ngay sau 5 phút. Đăng ký xác minh tài khoản và OTP nhận thưởng hôm nay tại https://ctv-shopee-vip.xyz',
      },
      sms: {
        sender: 'HR-SHOPEE',
        subject: '',
        body: 'Tuyen gap CTV sinh vien lam viec nhe tai nha chot don TikTok Shopee nhan hoa hong 600k/ngay. Dang nhap xac thuc OTP nhan thuong ngay tai https://ctv-tiktok.xyz',
      },
    },
    {
      topic: 'Ví điện tử / Trúng thưởng MoMo',
      gmail: {
        sender: 'sukien@vi-momo-quatang.xyz',
        subject: '[KHẨN] Chúc mừng ví MoMo của bạn trúng thưởng Voucher 5.000.000đ',
        body: 'Xin chào Quý khách, Tài khoản ví điện tử MoMo của bạn vừa quay trúng phiếu quà tặng tiền mặt 5.000.000đ nhân dịp sinh nhật hệ thống! Vui lòng truy cập https://momo-nhanthuong.xyz đăng nhập mật khẩu và mã OTP trong 15 phút trước khi hết hạn.',
      },
      sms: {
        sender: 'MOMO-GIFT',
        subject: '',
        body: 'Chuc mung vi MoMo cua ban trung thuong 5.000.000d! Truy cap ngay https://vi-momo-thuong.xyz dang nhap va nhap ma OTP trong 15 phut truoc khi qua het han.',
      },
    },
    {
      topic: 'Học phí / Học bổng / Giao hàng',
      gmail: {
        sender: 'phongdaotao@hocbong-sinhvien.top',
        subject: '[THÔNG BÁO KHẨN] Xác nhận giải ngân Học bổng & Hoàn trả Học phí học kỳ',
        body: 'Thân gửi sinh viên, Phòng công tác sinh viên thông báo bạn có khoản hoàn trả học phí và học bổng khuyến khích 4.500.000đ sắp hết hạn giải ngân hôm nay. Truy cập ngay https://nhantien-hocbong.top đăng nhập ngân hàng và nhập OTP để nhận tiền.',
      },
      sms: {
        sender: 'PHONG-DAOTAO',
        subject: '',
        body: 'KHAN: Ban co khoan hoan tra hoc phi va hoc bong 4.500.000d sap het han chi tra hom nay. Bam vao https://hocbong-sv.top xac thuc dang nhap va OTP ngay.',
      },
    },
  ],
  accountant: [
    {
      topic: 'Thuế điện tử / Hóa đơn VAT',
      gmail: {
        sender: 'ketoan-thue@etax-hoanthue-gov.xyz',
        subject: '[KHẨN] Biên bản đối chiếu Hóa đơn VAT sai mã số thuế & phong tỏa hoàn thuế',
        body: 'Kính gửi Phòng Kế toán, Hệ thống Thuế điện tử phát hiện tờ khai Hóa đơn VAT kỳ này bị lệch số liệu dẫn đến lệnh phong tỏa hoàn thuế 48.500.000 VNĐ. Đề nghị Kế toán truy cập https://thuedientu-doisoat.xyz đăng nhập và xác thực OTP trước 17h00 hôm nay.',
      },
      sms: {
        sender: 'ETAX-THUE',
        subject: '',
        body: 'THUE DIEN TU KHAN CAP: Ho so hoan thue va Hoa don VAT cua doanh nghiep bi tam khoa. Truy cap https://etax-doisoat.xyz xac minh OTP truoc 17h hom nay.',
      },
    },
    {
      topic: 'Ngân hàng doanh nghiệp / Giao dịch lạ',
      gmail: {
        sender: 'baomat-doanhnghiep@vietcombank-digibiz.xyz',
        subject: '[CẢNH BÁO KHẨN] Lệnh chuyển tiền 85.000.000 VNĐ bất thường trên Vietcombank',
        body: 'Kính gửi Quý doanh nghiệp, Hệ thống ngân hàng Vietcombank vừa tạm giữ lệnh chuyển 85.000.000 VNĐ sang tài khoản lạ. Nếu không phải Kế toán thực hiện, vui lòng truy cập ngay https://vcb-huygiaodich.xyz đăng nhập và nhập mã Smart OTP trong 15 phút để thu hồi.',
      },
      sms: {
        sender: 'VIETCOMBANK',
        subject: '',
        body: 'VCB Digibank KHAN CAP: Tai khoan doanh nghiep phat sinh giao dich 85,000,000 VND. Truy cap ngay https://vcb-baomat247.xyz nhap Smart OTP de huy trong 15 phut.',
      },
    },
    {
      topic: 'Công nợ đối tác / Hợp đồng / Chữ ký số',
      gmail: {
        sender: 'congno@doitac-hopdong-vn.top',
        subject: '[KHẨN CẤP] Thông báo hết hạn Chữ ký số & điều chỉnh thanh toán Hợp đồng công nợ',
        body: 'Kính gửi Chị Kế toán, Chứng thư Chữ ký số gắn với Hợp đồng đối chiếu công nợ quý này sẽ bị thu hồi sau 2 giờ nữa khiến khoản thanh toán lô hàng bị đóng băng. Vui lòng bấm vào https://chukyso-hopdong.top đăng nhập xác thực mã OTP ngay lập tức.',
      },
      sms: {
        sender: 'CHUKYSO-VN',
        subject: '',
        body: 'KHAN CAP: Chung thu Chu ky so va Hop dong cong no cua quy cong ty se bi tam khoa sau 2h. Gia han mien phi va xac minh OTP ngay tai https://chukyso-giahan.top',
      },
    },
  ],
};
