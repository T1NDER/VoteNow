import React, { useState, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom';
import { PieChart, Pie, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, Trash2, BarChart3, Shield, Download } from 'lucide-react';
import './App.css';
import type { Poll, Question, QuestionType, Response, AnswerValue } from './types';

const initialPolls: Poll[] = [
  {
    id: '1',
    title: 'Выбор стека для нового проекта',
    description: 'Голосование только для сотрудников отдела разработки',
    questions: [
      { id: 'q1', type: 'single', text: 'Основной фреймворк', options: ['React', 'Vue', 'Angular', 'Svelte'] },
      { id: 'q2', type: 'rating', text: 'Насколько вы довольны текущим процессом CI/CD? (1-5)' },
    ],
    isVerifiedOnly: true,
    endDate: '2024-12-31',
    responses: [
      { id: 'r1', pollId: '1', answers: { q1: 'React', q2: 4 }, timestamp: 1700000000000, ipHash: 'mock_ip_1' },
      { id: 'r2', pollId: '1', answers: { q1: 'Vue', q2: 3 }, timestamp: 1700000100000, ipHash: 'mock_ip_2' },
    ]
  }
];

const PollContext = createContext<{
  polls: Poll[];
  addPoll: (poll: Poll) => void;
  addResponse: (pollId: string, response: Response) => void;
}>({ polls: initialPolls, addPoll: () => {}, addResponse: () => {} });

const COLORS = ['#4f46e5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

const PollCreator = () => {
  const { addPoll } = useContext(PollContext);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);

  const addQuestion = (type: QuestionType) => {
    const newQ: Question = {
      id: `q${crypto.randomUUID()}`,
      type,
      text: 'Новый вопрос',
      options: type !== 'open' && type !== 'rating' ? ['Вариант 1', 'Вариант 2'] : undefined
    };
    setQuestions([...questions, newQ]);
  };

  const updateQuestion = (id: string, field: keyof Question, value: unknown) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    const newPoll: Poll = {
      id: `poll_${crypto.randomUUID()}`,
      title,
      description: 'Описание опроса',
      questions,
      isVerifiedOnly: isVerified,
      endDate: new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      responses: []
    };
    addPoll(newPoll);
    navigate('/');
  };

  return (
    <div className="container">
      <h2>Конструктор опроса</h2>
      <form onSubmit={handleSubmit} className="card">
        <input className="input" placeholder="Название опроса" value={title} onChange={e => setTitle(e.target.value)} required />
        
        <label className="grid-2" style={{ marginBottom: '1rem', alignItems: 'center' }}>
          <span>Только для приглашенных (верификация)</span>
          <input type="checkbox" checked={isVerified} onChange={e => setIsVerified(e.target.checked)} style={{ width: 'auto' }} />
        </label>

        <div style={{ marginBottom: '1rem' }}>
          <h4>Добавить вопрос:</h4>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {(['single', 'multiple', 'rating', 'open', 'tournament'] as QuestionType[]).map(type => (
              <button key={type} type="button" className="btn btn-outline" onClick={() => addQuestion(type)}>
                <Plus size={16} /> {type === 'single' ? 'Одиночный' : type === 'multiple' ? 'Множественный' : type === 'rating' ? 'Рейтинг' : type === 'open' ? 'Открытый' : 'Турнир'}
              </button>
            ))}
          </div>
        </div>

        {questions.map((q) => (
          <div key={q.id} className="card" style={{ background: '#f1f5f9' }}>
            <div className="grid-2">
              <input className="input" value={q.text} onChange={e => updateQuestion(q.id, 'text', e.target.value)} />
              <select className="select" value={q.type} onChange={e => updateQuestion(q.id, 'type', e.target.value)}>
                <option value="single">Одиночный выбор</option>
                <option value="multiple">Множественный выбор</option>
                <option value="rating">Рейтинг (1-5)</option>
                <option value="open">Открытый вопрос</option>
                <option value="tournament">Турнирное голосование</option>
              </select>
            </div>
            
            {q.options && (
              <div>
                {q.options.map((opt, optIdx) => (
                  <input 
                    key={optIdx} 
                    className="input" 
                    style={{ marginBottom: '0.5rem' }} 
                    value={opt} 
                    onChange={e => {
                      const newOpts = [...q.options!];
                      newOpts[optIdx] = e.target.value;
                      updateQuestion(q.id, 'options', newOpts);
                    }} 
                  />
                ))}
                <button type="button" className="btn btn-outline" onClick={() => updateQuestion(q.id, 'options', [...q.options!, `Вариант ${q.options!.length + 1}`])}>
                  + Добавить вариант
                </button>
              </div>
            )}
            <button type="button" className="btn btn-danger" style={{ marginTop: '1rem' }} onClick={() => setQuestions(questions.filter(x => x.id !== q.id))}>
              <Trash2 size={16} /> Удалить вопрос
            </button>
          </div>
        ))}

        <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }}>Опубликовать опрос</button>
      </form>
    </div>
  );
};

const PollTaker = () => {
  const { id } = useParams<{ id: string }>();
  const { polls, addResponse } = useContext(PollContext);
  const navigate = useNavigate();
  const poll = polls.find(p => p.id === id);

  const [tournamentOrders, setTournamentOrders] = useState<Record<string, string[]>>({});
  const [isVerified, setIsVerified] = useState(!poll?.isVerifiedOnly);
  const [inviteCode, setInviteCode] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});

  if (!poll) return <div className="container">Опрос не найден</div>;

  const handleVerify = () => {
    if (inviteCode === '1234') {
      setIsVerified(true);
    } else {
      alert('Неверный код приглашения (попробуйте 1234)');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (captcha !== '5') {
      alert('Ошибка капчи: Сколько будет 2 + 3?');
      return;
    }
    
    const now = new Date().getTime()
    const mockResponse: Response = {
      id: crypto.randomUUID(),
      pollId: poll.id,
      answers,
      timestamp: now,
      ipHash: 'mock_user_ip_hash'
    };
    
    addResponse(poll.id, mockResponse);
    navigate(`/analytics/${poll.id}`);
  };

  if (!isVerified) {
    return (
      <div className="container" style={{ maxWidth: '400px', textAlign: 'center' }}>
        <div className="card">
          <Shield size={48} color="var(--primary)" style={{ marginBottom: '1rem' }} />
          <h3>Требуется верификация</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Этот опрос доступен только по приглашению. Введите код из SMS/Email.</p>
          <input className="input" placeholder="Код доступа (1234)" value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
          <button className="btn" style={{ width: '100%' }} onClick={handleVerify}>Подтвердить</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{poll.title}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>{poll.description}</p>
        
        <form onSubmit={handleSubmit}>
          {poll.questions.map(q => {
            const currentTournamentOpts = q.type === 'tournament' ? (tournamentOrders[q.id] || q.options!) : [];

            return (
              <div key={q.id} style={{ marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                <h4 style={{ marginBottom: '1rem' }}>{q.text}</h4>
                
                {q.type === 'single' && q.options?.map(opt => (
                  <label key={opt} style={{ display: 'block', marginBottom: '0.5rem', cursor: 'pointer' }}>
                    <input type="radio" name={q.id} value={opt} onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} style={{ marginRight: '0.5rem' }} />
                    {opt}
                  </label>
                ))}

                {q.type === 'multiple' && q.options?.map(opt => (
                  <label key={opt} style={{ display: 'block', marginBottom: '0.5rem', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      value={opt} 
                      onChange={e => {
                        const current = (answers[q.id] as string[]) || [];
                        const updated = e.target.checked ? [...current, opt] : current.filter((x: string) => x !== opt);
                        setAnswers({ ...answers, [q.id]: updated });
                      }} 
                      style={{ marginRight: '0.5rem' }} 
                    />
                    {opt}
                  </label>
                ))}

                {q.type === 'rating' && (
                  <div className="rating-group">
                    {[1, 2, 3, 4, 5].map(num => (
                      <button key={num} type="button" className={`rating-btn ${(answers[q.id] as number) === num ? 'active' : ''}`} onClick={() => setAnswers({ ...answers, [q.id]: num })}>
                        {num}
                      </button>
                    ))}
                  </div>
                )}

                {q.type === 'open' && (
                  <textarea className="textarea" rows={3} placeholder="Ваш ответ..." onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })} />
                )}

                {q.type === 'tournament' && q.options && (
                  <div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Расставьте варианты в порядке предпочтения (1 - лучший)</p>
                    {currentTournamentOpts.map((opt, idx) => (
                      <div key={opt} className="tournament-row">
                        <span style={{ fontWeight: 'bold', width: '20px' }}>{idx + 1}</span>
                        <span>{opt}</span>
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            disabled={idx === 0}
                            onClick={() => {
                              const newOpts = [...currentTournamentOpts];
                              [newOpts[idx], newOpts[idx - 1]] = [newOpts[idx - 1], newOpts[idx]];
                              setTournamentOrders(prev => ({ ...prev, [q.id]: newOpts }));
                              setAnswers(prev => ({ ...prev, [q.id]: newOpts }));
                            }}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline"
                            disabled={idx === currentTournamentOpts.length - 1}
                            onClick={() => {
                              const newOpts = [...currentTournamentOpts];
                              [newOpts[idx], newOpts[idx + 1]] = [newOpts[idx + 1], newOpts[idx]];
                              setTournamentOrders(prev => ({ ...prev, [q.id]: newOpts }));
                              setAnswers(prev => ({ ...prev, [q.id]: newOpts }));
                            }}
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    ))}
                    <button 
                      type="button" 
                      className="btn" 
                      style={{ marginTop: '1rem' }} 
                      onClick={() => setAnswers(prev => ({ ...prev, [q.id]: currentTournamentOpts }))}
                    >
                      Зафиксировать этот порядок
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          <div className="card" style={{ background: '#fef3c7', borderColor: '#f59e0b' }}>
            <h4>Защита от ботов</h4>
            <p>Сколько будет 2 + 3?</p>
            <input className="input" style={{ maxWidth: '100px', marginTop: '0.5rem' }} value={captcha} onChange={e => setCaptcha(e.target.value)} />
          </div>

          <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
            Отправить ответы
          </button>
        </form>
      </div>
    </div>
  );
};

const AnalyticsDashboard = () => {
  const { id } = useParams<{ id: string }>();
  const { polls } = useContext(PollContext);
  const poll = polls.find(p => p.id === id);

  if (!poll) return <div className="container">Опрос не найден</div>;

  const chartData = poll.questions.filter(q => q.type === 'single' || q.type === 'multiple').map(q => {
    const counts: Record<string, number> = {};
    poll.responses.forEach(r => {
      const ans = r.answers[q.id];
      if (Array.isArray(ans)) {
        ans.forEach((a: string) => {
          counts[a] = (counts[a] || 0) + 1;
        });
      } else if (typeof ans === 'string' && ans) {
        counts[ans] = (counts[ans] || 0) + 1;
      }
    });
    
    const dataWithColors = Object.entries(counts).map(([name, value], index) => ({
      name,
      value,
      fill: COLORS[index % COLORS.length]
    }));
    
    return { question: q.text, data: dataWithColors };
  });

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," + 
      "Response ID,Timestamp,Answers\n" +
      poll.responses.map(r => `${r.id},${new Date(r.timestamp).toLocaleString()},"${JSON.stringify(r.answers).replace(/"/g, '""')}"`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `poll_${poll.id}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2>Аналитика: {poll.title}</h2>
          <p style={{ color: 'var(--text-muted)' }}>Всего ответов: {poll.responses.length} | Статус: <span className="tag" style={{ color: 'var(--success)', background: '#dcfce7' }}>Активен</span></p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline" onClick={handleExport}><Download size={16} /> CSV</button>
          <button className="btn btn-outline" onClick={() => alert('PDF экспорт требует подключения библиотеки jspdf')}><Download size={16} /> PDF</button>
        </div>
      </div>

      <div className="grid-2">
        {chartData.map((chart, idx) => (
          <div key={idx} className="card">
            <h4 style={{ textAlign: 'center', marginBottom: '1rem' }}>{chart.question}</h4>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie 
                  data={chart.data} 
                  cx="50%" 
                  cy="50%" 
                  outerRadius={80} 
                  dataKey="value" 
                  label
                />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ))}
        
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h4>Последние ответы (Real-time)</h4>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '0.5rem' }}>ID</th>
                <th style={{ padding: '0.5rem' }}>Время</th>
                <th style={{ padding: '0.5rem' }}>Данные</th>
              </tr>
            </thead>
            <tbody>
              {poll.responses.slice(-5).reverse().map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem' }}>{r.id.slice(-4)}</td>
                  <td style={{ padding: '0.5rem' }}>{new Date(r.timestamp).toLocaleTimeString()}</td>
                  <td style={{ padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                    {JSON.stringify(r.answers).slice(0, 50)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const Home = () => {
  const { polls } = useContext(PollContext);
  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>VoteNow Platform</h1>
        <Link to="/create" className="btn"><Plus size={18} /> Создать опрос</Link>
      </div>
      
      <div className="grid-2">
        {polls.map(poll => (
          <div key={poll.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="tag">{poll.isVerifiedOnly ? '🔒 Приватный' : '🌍 Публичный'}</span>
              <span className="tag">До {poll.endDate}</span>
            </div>
            <h3>{poll.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{poll.responses.length} ответов</p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to={`/poll/${poll.id}`} className="btn" style={{ flex: 1, justifyContent: 'center' }}>Пройти</Link>
              <Link to={`/analytics/${poll.id}`} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}><BarChart3 size={16} /> Результаты</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

function App() {
  const [polls, setPolls] = useState<Poll[]>(initialPolls);

  const addPoll = (poll: Poll) => setPolls([...polls, poll]);
  
  const addResponse = (pollId: string, response: Response) => {
    setPolls(prev => prev.map(p => 
      p.id === pollId ? { ...p, responses: [...p.responses, response] } : p
    ));
  };

  return (
    <PollContext.Provider value={{ polls, addPoll, addResponse }}>
      <BrowserRouter>
        <nav style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '1rem 2rem' }}>
          <div className="container" style={{ padding: 0, display: 'flex', gap: '2rem' }}>
            <Link to="/" style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary)', textDecoration: 'none' }}>VoteNow</Link>
            <div className="nav" style={{ margin: 0, border: 'none', padding: 0 }}>
              <Link to="/">Опросы</Link>
              <Link to="/create">Создать</Link>
            </div>
          </div>
        </nav>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<PollCreator />} />
          <Route path="/poll/:id" element={<PollTaker />} />
          <Route path="/analytics/:id" element={<AnalyticsDashboard />} />
        </Routes>
      </BrowserRouter>
    </PollContext.Provider>
  );
}

export default App;