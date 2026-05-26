import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Phone, 
  Mail, 
  Users, 
  Copy, 
  Sun, 
  Moon, 
  Folder, 
  Database, 
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  X
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './supabaseClient'

// 초성 추출 함수 (한글 초성 검색용)
const getChoseung = (text) => {
  if (!text) return '';
  const CHOSEUNG = [
    'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
    'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
  ];
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) - 44032;
    if (code > -1 && code < 11172) {
      result += CHOSEUNG[Math.floor(code / 588)];
    } else {
      result += text.charAt(i);
    }
  }
  return result;
}

// 전화번호 자동 하이픈 포맷터
const formatPhoneNumber = (value) => {
  if (!value) return value;
  const phoneNumber = value.replace(/[^\d]/g, '');
  const phoneNumberLength = phoneNumber.length;
  if (phoneNumberLength < 4) return phoneNumber;
  if (phoneNumberLength < 8) {
    return `${phoneNumber.slice(0, 3)}-${phoneNumber.slice(3)}`;
  }
  return `${phoneNumber.slice(0, 3)}-${phoneNumber.slice(3, 7)}-${phoneNumber.slice(7, 11)}`;
}

function App() {
  // 테마 상태 (기본 다크모드)
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  })

  // 연락처 목록 및 필터링 상태
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGroup, setSelectedGroup] = useState('전체')
  
  // 모달 상태
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('add') // 'add' | 'edit'
  const [currentContact, setCurrentContact] = useState({
    id: null,
    name: '',
    phone: '',
    email: '',
    group_name: '미지정'
  })

  // 삭제 확인 모달 상태
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)
  
  // 토스트 메시지 상태
  const [toasts, setToasts] = useState([])

  // 데이터 로딩 소스 표시 ('supabase' | 'localstorage')
  const [dataSource, setDataSource] = useState(isSupabaseConfigured ? 'supabase' : 'localstorage')

  // 테마 변경 적용
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  // 토스트 메시지 추가 유틸리티
  const showToast = (message, type = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }

  // 연락처 목록 불러오기
  const fetchContacts = async () => {
    setLoading(true)
    if (dataSource === 'supabase' && supabase) {
      try {
        const { data, error } = await supabase
          .from('contacts')
          .select('*')
          .order('name', { ascending: true })

        if (error) throw error
        setContacts(data || [])
      } catch (error) {
        console.error('Supabase fetch error, fallback to local storage:', error)
        showToast('DB 연결 실패. 로컬 데이터로 대체합니다.', 'error')
        setDataSource('localstorage')
        loadLocalStorageContacts()
      } finally {
        setLoading(false)
      }
    } else {
      loadLocalStorageContacts()
      setLoading(false)
    }
  }

  const loadLocalStorageContacts = () => {
    const localData = localStorage.getItem('sad_contacts')
    if (localData) {
      setContacts(JSON.parse(localData).sort((a, b) => a.name.localeCompare(b.name, 'ko')))
    } else {
      // 초기 데모 데이터셋
      const demoData = [
        { id: 1, name: '홍길동', phone: '010-1234-5678', email: 'gildong@example.com', group_name: '친구' },
        { id: 2, name: '이순신', phone: '010-9876-5432', email: 'sunshin@example.com', group_name: '직장' },
        { id: 3, name: '강감찬', phone: '010-5555-5555', email: 'gamchan@example.com', group_name: '가족' }
      ]
      localStorage.setItem('sad_contacts', JSON.stringify(demoData))
      setContacts(demoData)
    }
  }

  // 데이터 소스 변경 시 새로 로드
  useEffect(() => {
    fetchContacts()
  }, [dataSource])

  // 연락처 저장 (추가/수정)
  const handleSave = async (e) => {
    e.preventDefault()
    
    if (!currentContact.name.trim() || !currentContact.phone.trim()) {
      showToast('이름과 전화번호는 필수 입력 항목입니다.', 'error')
      return
    }

    if (dataSource === 'supabase' && supabase) {
      try {
        if (modalMode === 'add') {
          // 등록
          const { error } = await supabase
            .from('contacts')
            .insert([{
              name: currentContact.name,
              phone: currentContact.phone,
              email: currentContact.email || null,
              group_name: currentContact.group_name
            }])
          if (error) throw error
          showToast('연락처가 추가되었습니다.')
        } else {
          // 수정
          const { error } = await supabase
            .from('contacts')
            .update({
              name: currentContact.name,
              phone: currentContact.phone,
              email: currentContact.email || null,
              group_name: currentContact.group_name
            })
            .eq('id', currentContact.id)
          if (error) throw error
          showToast('연락처가 수정되었습니다.')
        }
        fetchContacts()
        setIsModalOpen(false)
      } catch (error) {
        console.error('Supabase save error:', error)
        showToast('저장 중 오류가 발생했습니다.', 'error')
      }
    } else {
      // LocalStorage 저장 처리
      const localData = localStorage.getItem('sad_contacts')
      let list = localData ? JSON.parse(localData) : []

      if (modalMode === 'add') {
        const newContact = {
          ...currentContact,
          id: Date.now() // 고유 ID 부여
        }
        list.push(newContact)
        showToast('연락처가 추가되었습니다. (로컬)')
      } else {
        list = list.map(c => c.id === currentContact.id ? currentContact : c)
        showToast('연락처가 수정되었습니다. (로컬)')
      }

      localStorage.setItem('sad_contacts', JSON.stringify(list))
      setContacts(list.sort((a, b) => a.name.localeCompare(b.name, 'ko')))
      setIsModalOpen(false)
    }
  }

  // 연락처 삭제
  const handleDelete = async (id) => {
    if (dataSource === 'supabase' && supabase) {
      try {
        const { error } = await supabase
          .from('contacts')
          .delete()
          .eq('id', id)
        
        if (error) throw error
        showToast('연락처가 삭제되었습니다.')
        fetchContacts()
      } catch (error) {
        console.error('Supabase delete error:', error)
        showToast('삭제 중 오류가 발생했습니다.', 'error')
      }
    } else {
      const localData = localStorage.getItem('sad_contacts')
      if (localData) {
        const list = JSON.parse(localData).filter(c => c.id !== id)
        localStorage.setItem('sad_contacts', JSON.stringify(list))
        setContacts(list.sort((a, b) => a.name.localeCompare(b.name, 'ko')))
        showToast('연락처가 삭제되었습니다. (로컬)')
      }
    }
    setDeleteConfirmId(null)
  }

  // 클립보드에 복사
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    showToast(`클립보드에 복사되었습니다: ${text}`)
  }

  // 연락처 검색 및 필터링 적용
  const filteredContacts = contacts.filter(contact => {
    // 1. 그룹 필터링
    if (selectedGroup !== '전체' && contact.group_name !== selectedGroup) {
      return false
    }

    // 2. 검색어 필터링 (초성 검색 및 이름/전화번호 통합)
    if (!searchQuery) return true

    const query = searchQuery.toLowerCase().trim()
    const nameChoseung = getChoseung(contact.name)
    const queryChoseung = getChoseung(query)

    return (
      contact.name.toLowerCase().includes(query) ||
      nameChoseung.includes(queryChoseung) ||
      contact.phone.replace(/-/g, '').includes(query) ||
      (contact.email && contact.email.toLowerCase().includes(query))
    )
  })

  // 모달 열기 (추가 모드)
  const openAddModal = () => {
    setModalMode('add')
    setCurrentContact({
      id: null,
      name: '',
      phone: '',
      email: '',
      group_name: '미지정'
    })
    setIsModalOpen(true)
  }

  // 모달 열기 (수정 모드)
  const openEditModal = (contact) => {
    setModalMode('edit')
    setCurrentContact({ ...contact })
    setIsModalOpen(true)
  }

  // 그룹 목록 정의
  const groups = ['전체', '가족', '친구', '직장', '미지정']

  // 랜덤 아바타 컬러 생성용
  const getAvatarColor = (name) => {
    const colors = [
      '#f43f5e', '#ec4899', '#d946ef', '#a855f7', 
      '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', 
      '#06b6d4', '#14b8a6', '#10b981', '#22c55e'
    ]
    const code = name.charCodeAt(0) || 0
    return colors[code % colors.length]
  }

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* 스타일시트 내부 주입 (추가적인 CSS 레이아웃 제어) */}
      <style>{`
        .app-container {
          background-color: var(--bg-primary);
          color: var(--text-primary);
        }
        .app-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 0;
          border-bottom: 1px solid var(--border-color);
        }
        .logo-section {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .logo-icon {
          font-size: 2rem;
        }
        .logo-title {
          font-size: 1.6rem;
          font-family: var(--font-heading);
          background: linear-gradient(135deg, var(--accent-primary) 0%, #a855f7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .layout-main {
          display: grid;
          grid-template-columns: 280px 1fr;
          gap: 30px;
          padding: 30px 0;
          flex: 1;
        }
        @media (max-width: 900px) {
          .layout-main {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }
        .sidebar {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .sidebar-section {
          padding: 20px;
        }
        .group-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          border-radius: var(--radius-md);
          cursor: pointer;
          font-weight: 500;
          color: var(--text-secondary);
          margin-bottom: 6px;
          transition: all 0.2s ease;
        }
        .group-item:hover {
          background-color: var(--bg-primary);
          color: var(--text-primary);
        }
        .group-item.active {
          background-color: var(--accent-light);
          color: var(--accent-primary);
        }
        .content-area {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .search-container {
          position: relative;
          width: 100%;
        }
        .search-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }
        .search-input {
          padding-left: 48px;
        }
        .contact-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }
        .contact-card {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 15px;
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .contact-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-lg);
          border-color: var(--accent-primary);
        }
        .card-header {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .avatar {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: 1.2rem;
          font-family: var(--font-heading);
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .contact-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
          min-width: 0;
        }
        .contact-name {
          font-size: 1.15rem;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .contact-group-tag {
          font-size: 0.75rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: var(--radius-full);
          background-color: var(--border-color);
          color: var(--text-secondary);
          align-self: flex-start;
        }
        .card-body {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.9rem;
          color: var(--text-secondary);
        }
        .info-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .info-link {
          color: var(--text-secondary);
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 6px;
          word-break: break-all;
        }
        .info-link:hover {
          color: var(--accent-primary);
        }
        .card-actions {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          border-top: 1px solid var(--border-color);
          padding-top: 12px;
        }
        .action-btn {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: 1px solid var(--border-color);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .action-btn:hover {
          background-color: var(--bg-primary);
          color: var(--text-primary);
        }
        .action-btn-danger:hover {
          background-color: var(--danger-light);
          color: var(--danger-color);
          border-color: var(--danger-color);
        }
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: var(--modal-overlay);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
          backdrop-filter: blur(4px);
        }
        .modal-content {
          width: 100%;
          max-width: 480px;
          padding: 30px;
          position: relative;
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        .modal-close {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          border-radius: var(--radius-sm);
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .modal-close:hover {
          background-color: var(--bg-primary);
          color: var(--text-primary);
        }
        .db-status-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 20px;
          border-radius: var(--radius-md);
          margin-bottom: 20px;
          font-size: 0.9rem;
          font-weight: 500;
        }
        .status-supabase {
          background-color: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
        }
        [data-theme="dark"] .status-supabase {
          background-color: rgba(6, 95, 70, 0.15);
          color: #34d399;
          border: 1px solid rgba(52, 211, 153, 0.3);
        }
        .status-local {
          background-color: #fffbeb;
          color: #92400e;
          border: 1px solid #fde68a;
        }
        [data-theme="dark"] .status-local {
          background-color: rgba(146, 64, 14, 0.15);
          color: #fbbf24;
          border: 1px solid rgba(251, 191, 36, 0.3);
        }
        .source-switcher {
          display: flex;
          gap: 6px;
          background: var(--bg-primary);
          padding: 4px;
          border-radius: var(--radius-sm);
          border: 1px solid var(--border-color);
        }
        .source-tab {
          padding: 6px 12px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          border-radius: 4px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
        }
        .source-tab.active {
          background: var(--bg-secondary);
          color: var(--accent-primary);
          box-shadow: var(--shadow-sm);
        }
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 20px;
          text-align: center;
          color: var(--text-muted);
          gap: 16px;
        }
        .empty-icon {
          width: 64px;
          height: 64px;
          color: var(--border-color);
        }
      `}</style>

      {/* 헤더 */}
      <header className="border-bottom">
        <div className="container app-header">
          <div className="logo-section">
            <span className="logo-icon">📖</span>
            <h1 className="logo-title">SAD Phone Book</h1>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* 데이터소스 스위처 */}
            <div className="source-switcher">
              <button 
                className={`source-tab ${dataSource === 'supabase' ? 'active' : ''}`}
                onClick={() => {
                  if (!isSupabaseConfigured) {
                    showToast('Supabase 연결 설정이 없습니다.', 'error')
                    return
                  }
                  setDataSource('supabase')
                }}
              >
                Supabase DB
              </button>
              <button 
                className={`source-tab ${dataSource === 'localstorage' ? 'active' : ''}`}
                onClick={() => setDataSource('localstorage')}
              >
                Local Storage
              </button>
            </div>

            {/* 테마 스위치 */}
            <button 
              className="btn btn-secondary btn-icon" 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="테마 전환"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* 메인 본문 */}
      <main className="container flex-1">
        {/* 데이터베이스 소스 상태 배너 */}
        {dataSource === 'localstorage' ? (
          <div className="db-status-banner status-local animate-fade-in" style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle size={18} />
              <span>
                {!isSupabaseConfigured 
                  ? "Supabase 연결 정보가 비어있어 로컬 브라우저 저장소 모드로 작동 중입니다. (db_setup.sql 및 env.local 설정 필요)" 
                  : "현재 로컬 브라우저 저장소 모드로 동작 중입니다."}
              </span>
            </div>
            {isSupabaseConfigured && (
              <button 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => setDataSource('supabase')}
              >
                DB 연동하기
              </button>
            )}
          </div>
        ) : (
          <div className="db-status-banner status-supabase animate-fade-in" style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Database size={18} />
              <span>Supabase 데이터베이스에 연결되어 실시간으로 동기화 중입니다.</span>
            </div>
          </div>
        )}

        <div className="layout-main">
          {/* 사이드바 */}
          <aside className="sidebar">
            <div className="glass-card sidebar-section">
              <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>그룹 필터</h2>
              <nav>
                {groups.map(grp => {
                  const count = grp === '전체' 
                    ? contacts.length 
                    : contacts.filter(c => c.group_name === grp).length
                  
                  return (
                    <div 
                      key={grp} 
                      className={`group-item ${selectedGroup === grp ? 'active' : ''}`}
                      onClick={() => setSelectedGroup(grp)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Folder size={16} />
                        <span>{grp}</span>
                      </div>
                      <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>({count})</span>
                    </div>
                  )
                })}
              </nav>
            </div>

            {/* 안내용 박스 */}
            <div className="glass-card sidebar-section" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--text-primary)', fontWeight: '600' }}>
                <Info size={16} />
                <span>팁</span>
              </div>
              <p>이름의 초성만 쳐도 한글 초성 검색이 작동합니다. 예: 'ㅎㄱㄷ' 입력시 '홍길동' 매칭.</p>
              <p style={{ marginTop: '8px' }}>카드에서 전화번호나 이메일을 누르면 즉시 클립보드 복사 또는 연결이 이루어집니다.</p>
            </div>
          </aside>

          {/* 콘텐츠 영역 */}
          <section className="content-area">
            {/* 검색 및 필터 헤더 */}
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="search-container flex-1">
                <Search className="search-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="이름, 초성, 전화번호, 이메일 검색..." 
                  className="form-input search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <button className="btn btn-primary" onClick={openAddModal}>
                <Plus size={18} />
                <span>새 연락처 추가</span>
              </button>
            </div>

            {/* 로딩 표시 */}
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                <div className="spinner"></div>
              </div>
            ) : filteredContacts.length > 0 ? (
              /* 연락처 카드 그리드 */
              <div className="contact-grid">
                {filteredContacts.map(contact => (
                  <div key={contact.id} className="glass-card contact-card animate-scale-up">
                    <div className="card-header">
                      <div className="avatar" style={{ backgroundColor: getAvatarColor(contact.name) }}>
                        {contact.name.charAt(0)}
                      </div>
                      <div className="contact-info">
                        <span className="contact-name">{contact.name}</span>
                        <span className="contact-group-tag">{contact.group_name || '미지정'}</span>
                      </div>
                    </div>

                    <div className="card-body">
                      <div className="info-row">
                        <Phone size={14} className="text-muted" />
                        <span 
                          className="info-link" 
                          onClick={() => copyToClipboard(contact.phone)} 
                          style={{ cursor: 'pointer' }}
                          title="클립보드에 복사"
                        >
                          {contact.phone}
                          <Copy size={10} style={{ opacity: 0.5 }} />
                        </span>
                      </div>
                      
                      <div className="info-row">
                        <Mail size={14} className="text-muted" />
                        {contact.email ? (
                          <span 
                            className="info-link" 
                            onClick={() => copyToClipboard(contact.email)} 
                            style={{ cursor: 'pointer' }}
                            title="클립보드에 복사"
                          >
                            {contact.email}
                            <Copy size={10} style={{ opacity: 0.5 }} />
                          </span>
                        ) : (
                          <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>이메일 없음</span>
                        )}
                      </div>
                    </div>

                    <div className="card-actions">
                      <button 
                        className="action-btn" 
                        onClick={() => openEditModal(contact)}
                        title="수정"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        className="action-btn action-btn-danger" 
                        onClick={() => setDeleteConfirmId(contact.id)}
                        title="삭제"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* 데이터가 없는 경우 */
              <div className="glass-card empty-state animate-fade-in">
                <Users className="empty-icon" />
                <div>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '6px' }}>검색 결과가 없습니다</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>새 연락처를 추가하거나 다른 검색어를 입력해 보세요.</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* 하단 푸터 */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '24px 0', marginTop: 'auto', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        <div className="container">
          <p>© 2026 SAD Phone Book. Powered by Supabase & Vercel.</p>
        </div>
      </footer>

      {/* 연락처 추가/수정 모달 */}
      {isModalOpen && (
        <div className="modal-overlay animate-fade-in" onClick={() => setIsModalOpen(false)}>
          <div className="glass-card modal-content animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.4rem' }}>
                {modalMode === 'add' ? '새 연락처 추가' : '연락처 수정'}
              </h2>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">이름 *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="홍길동"
                  value={currentContact.name}
                  onChange={(e) => setCurrentContact({...currentContact, name: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label className="form-label">전화번호 *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  placeholder="010-0000-0000"
                  value={currentContact.phone}
                  onChange={(e) => {
                    const formatted = formatPhoneNumber(e.target.value);
                    setCurrentContact({...currentContact, phone: formatted});
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">이메일</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="user@example.com"
                  value={currentContact.email}
                  onChange={(e) => setCurrentContact({...currentContact, email: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label className="form-label">그룹 분류</label>
                <select 
                  className="form-input form-select"
                  value={currentContact.group_name}
                  onChange={(e) => setCurrentContact({...currentContact, group_name: e.target.value})}
                >
                  <option value="미지정">미지정</option>
                  <option value="가족">가족</option>
                  <option value="친구">친구</option>
                  <option value="직장">직장</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '30px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>취소</button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'add' ? '등록' : '저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 삭제 재확인 모달 */}
      {deleteConfirmId && (
        <div className="modal-overlay animate-fade-in" onClick={() => setDeleteConfirmId(null)}>
          <div className="glass-card modal-content animate-scale-up" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>연락처 삭제</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px', lineHeight: '1.5' }}>
              정말로 이 연락처를 삭제하시겠습니까? 삭제된 정보는 되돌릴 수 없습니다.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteConfirmId(null)}>취소</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirmId)}>삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* 토스트 메시지 알림 영역 */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}
          >
            {toast.type === 'success' ? <CheckCircle size={18} style={{ color: '#10b981' }} /> : <XCircle size={18} style={{ color: 'var(--danger-color)' }} />}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App
