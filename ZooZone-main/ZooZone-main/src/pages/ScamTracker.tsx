import { useState, useEffect } from 'react';
import { apiUrl } from '../lib/api';

type ScamCategory = 'all' | 'email' | 'text' | 'call';
type SearchMode = 'browse' | 'similar' | 'company';

interface Scam {
  scam_id: string;
  title: string;
  content: string;
  type: string;
  category: string;
  severity: number;
  report_count: number;
  source: string;
  first_reported: string | null;
  similarity_score?: number;
}

const CATEGORY_LABELS: Record<ScamCategory, string> = {
  all: 'Tất cả',
  email: 'Email',
  text: 'Tin nhắn',
  call: 'Cuộc gọi',
};

const TYPE_LABELS: Record<string, string> = {
  email: 'Email',
  text: 'Tin nhắn SMS',
  call: 'Cuộc gọi',
};

export default function ScamTracker() {
  const [selectedCategory, setSelectedCategory] = useState<ScamCategory>('all');
  const [scams, setScams] = useState<Scam[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<SearchMode>('browse');
  const [userContent, setUserContent] = useState('');
  const [companyName, setCompanyName] = useState('');

  useEffect(() => {
    if (searchMode === 'browse') {
      fetchScamsByCategory(selectedCategory);
    }
  }, [selectedCategory, searchMode]);

  const fetchScamsByCategory = async (category: ScamCategory) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const url =
        category === 'all'
          ? apiUrl('/api/scams')
          : apiUrl(`/api/scams?type=${category}`);
      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setScams(data.scams || []);
      } else {
        setScams([]);
        setErrorMessage(data.error || 'Không thể tải danh sách lừa đảo từ cơ sở dữ liệu.');
      }
    } catch (error) {
      console.error('Error fetching scams:', error);
      setScams([]);
      setErrorMessage('Không thể kết nối đến máy chủ backend.');
    } finally {
      setLoading(false);
    }
  };

  const findSimilarScams = async () => {
    if (!userContent.trim()) return;

    setLoading(true);
    setErrorMessage(null);
    setSearchMode('similar');
    try {
      const body =
        selectedCategory === 'all'
          ? { content: userContent }
          : { content: userContent, type: selectedCategory };

      const response = await fetch(apiUrl('/api/scams/find-similar'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();

      if (data.success) {
        setScams(data.scams || []);
      } else {
        setScams([]);
        setErrorMessage(data.error || 'Không thể tìm kiếm vụ lừa đảo tương tự.');
      }
    } catch (error) {
      console.error('Error finding similar scams:', error);
      setScams([]);
      setErrorMessage('Không thể kết nối đến máy chủ backend.');
    } finally {
      setLoading(false);
    }
  };

  const searchByCompany = async () => {
    if (!companyName.trim()) return;

    setLoading(true);
    setErrorMessage(null);
    setSearchMode('company');
    try {
      const response = await fetch(
        apiUrl(`/api/scams/by-company?company=${encodeURIComponent(companyName)}`)
      );
      const data = await response.json();

      if (data.success) {
        setScams(data.scams || []);
      } else {
        setScams([]);
        setErrorMessage(data.error || 'Không thể tra cứu theo tên tổ chức.');
      }
    } catch (error) {
      console.error('Error searching by company:', error);
      setScams([]);
      setErrorMessage('Không thể kết nối đến máy chủ backend.');
    } finally {
      setLoading(false);
    }
  };

  const resetToBrowse = () => {
    setSearchMode('browse');
    setUserContent('');
    setCompanyName('');
    fetchScamsByCategory(selectedCategory);
  };

  const getSeverityColor = (severity: number) => {
    if (severity >= 8) return 'text-red-700';
    if (severity >= 6) return 'text-orange-700';
    if (severity >= 4) return 'text-yellow-700';
    return 'text-green-700';
  };

  const getCategoryIcon = (category: ScamCategory) => {
    switch (category) {
      case 'all': return '🌐';
      case 'email': return '📧';
      case 'text': return '💬';
      case 'call': return '📞';
    }
  };

  return (
    <div>

      {/* Bộ lọc theo danh mục */}
      <div className="flex flex-wrap gap-4 mb-8">
        {(['all', 'email', 'text', 'call'] as ScamCategory[]).map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
              selectedCategory === category
                ? 'bg-brand text-white'
                : 'bg-surface-soft text-ink-soft border border-line hover:bg-surface-soft'
            }`}
          >
            <span className="text-2xl">{getCategoryIcon(category)}</span>
            <span>{CATEGORY_LABELS[category]}</span>
          </button>
        ))}
      </div>

      {/* Công cụ tìm kiếm */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Tìm các vụ lừa đảo tương tự */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-ink mb-3 flex items-center gap-2">
            🔍 Tìm lừa đảo tương tự
          </h3>
          <p className="text-sm text-ink-soft mb-4">
            Dán nội dung {selectedCategory === 'all' ? 'đáng ngờ' : CATEGORY_LABELS[selectedCategory].toLowerCase()} để tìm các vụ lừa đảo tương tự trong cơ sở dữ liệu
          </p>
          <textarea
            value={userContent}
            onChange={(e) => setUserContent(e.target.value)}
            placeholder={
              selectedCategory === 'all'
                ? 'Dán nội dung đáng ngờ vào đây...'
                : `Dán nội dung ${CATEGORY_LABELS[selectedCategory].toLowerCase()} vào đây...`
            }
            className="w-full bg-surface-soft text-ink rounded-lg p-3 border border-line focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none mb-3 min-h-[100px]"
          />
          <button
            onClick={findSimilarScams}
            disabled={!userContent.trim() || loading}
            className="w-full bg-brand hover:bg-brand-dark text-white font-semibold py-2 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tìm vụ việc tương tự
          </button>
        </div>

        {/* Tra cứu theo tổ chức / thương hiệu */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-ink mb-3 flex items-center gap-2">
            🏢 Tra cứu theo tổ chức / thương hiệu
          </h3>
          <p className="text-sm text-ink-soft mb-4">
            Nhập tên ngân hàng, công ty hoặc cơ quan để xem các vụ giả mạo liên quan
          </p>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchByCompany()}
            placeholder="VD: Vietcombank, MoMo, PayPal, Amazon, Công an..."
            className="w-full bg-surface-soft text-ink rounded-lg p-3 border border-line focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none mb-3"
          />
          <button
            onClick={searchByCompany}
            disabled={!companyName.trim() || loading}
            className="w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-2 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tra cứu tổ chức
          </button>
        </div>
      </div>

      {/* Hiển thị chế độ tìm kiếm đang bật và nút đặt lại */}
      {searchMode !== 'browse' && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-brand font-semibold">
              {searchMode === 'similar' ? '🔍 Kết quả tìm lừa đảo tương tự' : '🏢 Kết quả tra cứu theo tổ chức'}
            </span>
            {searchMode === 'similar' && selectedCategory !== 'all' && (
              <span className="text-sm text-ink-soft">
                cho loại {CATEGORY_LABELS[selectedCategory].toLowerCase()}
              </span>
            )}
            {searchMode === 'company' && (
              <span className="text-sm text-ink-soft">với từ khóa "{companyName}"</span>
            )}
          </div>
          <button
            onClick={resetToBrowse}
            className="px-4 py-2 bg-surface-soft hover:bg-line text-ink-soft border border-line font-semibold rounded-lg transition-all"
          >
            Xem tất cả
          </button>
        </div>
      )}

      {/* Thông báo lỗi */}
      {errorMessage && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 text-sm font-medium">Lỗi tải dữ liệu: {errorMessage}</p>
        </div>
      )}

      {/* Danh sách vụ lừa đảo */}
      {loading ? (
        <div className="text-center text-ink-soft py-12">
          Đang tải dữ liệu lừa đảo...
        </div>
      ) : scams.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-ink-soft">
            {searchMode === 'browse'
              ? selectedCategory === 'all'
                ? 'Chưa có dữ liệu lừa đảo nào trong cơ sở dữ liệu.'
                : `Chưa có dữ liệu lừa đảo loại ${CATEGORY_LABELS[selectedCategory].toLowerCase()} trong cơ sở dữ liệu.`
              : searchMode === 'similar'
              ? 'Không tìm thấy vụ lừa đảo nào tương tự. Hãy thử nội dung khác hoặc xem toàn bộ danh sách.'
              : `Không tìm thấy vụ lừa đảo nào liên quan đến "${companyName}". Hãy thử tên tổ chức khác.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-ink">
              Tìm thấy {scams.length} vụ lừa đảo
            </h2>
          </div>

          <div className="grid gap-4">
            {scams.map((scam) => (
              <div
                key={scam.scam_id}
                className="card p-5 transition-all"
              >
                <div className="flex justify-between items-start mb-3 gap-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-semibold text-ink text-lg">{scam.title}</h3>
                    {selectedCategory === 'all' && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-surface-soft text-ink-soft">
                        {TYPE_LABELS[scam.type] || scam.type}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {scam.similarity_score !== undefined && (
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-brand">
                        Trùng khớp {Math.round(scam.similarity_score * 100)}%
                      </span>
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityColor(scam.severity)}`}>
                      Mức độ: {scam.severity}/10
                    </span>
                  </div>
                </div>

                <p className="text-ink-soft mb-4">{scam.content}</p>

                <div className="flex flex-wrap gap-4 text-sm text-ink-soft">
                  <span>📊 Lượt báo cáo: {scam.report_count}</span>
                  <span>🔗 Nguồn: {scam.source}</span>
                  {scam.first_reported && (
                    <span>📅 Ghi nhận lần đầu: {new Date(scam.first_reported).toLocaleDateString('vi-VN')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
