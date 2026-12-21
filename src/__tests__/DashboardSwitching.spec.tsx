import { ToastContainer } from "../components/ui/ToastContainer";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Mock } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { CaseOwner } from '../context/caseOwner';
import { CaseWorkspace, useCaseWorkspace } from '../context/caseWorkspace';
import { MonitoredCase } from '../components/MonitoredCase';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { i18n } from '../test/setup';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { Dashboard } from '../pages/Dashboard';
import { AuthContext } from '../context/AuthContextInstance';
import { ToastProvider } from '../context/ToastContext';
import { ThemeContext } from '../context/ThemeContextInstance';
import { analyticsService } from '../services/analyticsService';

vi.mock("../services/productEvents", () => ({ recordReportViewed: vi.fn() }));
vi.mock('../utils/confetti', () => ({ fireConfetti: vi.fn() }));

vi.mock('../services/analyticsService', () => ({
  analyticsService: {
    getUserProjects: vi.fn(),
    importCase: vi.fn(), previewImport: vi.fn(),
    analyzeProject: vi.fn(),
    analyzeSelected: vi.fn(),
    removeTagFromProject: vi.fn().mockResolvedValue({ success: true }),
    getProjectDetails: vi.fn(),
    getProjectHistory: vi.fn(),
    toggleAutoUpdate: vi.fn().mockResolvedValue({}),
    toggleAllTagsOnChart: vi.fn().mockResolvedValue({}),
  },
}));

const mockAuthContextValue = {
  user: 'user-123',
  profile: { id: 'user-123', email: 'test@example.com', plan: 'PRO_STREAM', isEmailVerified: true },
  isLoading: false,
  isAuthenticated: true,
  isAdmin: false,
  login: vi.fn(),
  register: vi.fn(),
  verifyCode: vi.fn(),
  resendCode: vi.fn(),
  logout: vi.fn(),
};

const mockProjectA = {
  id: 'arche-perfume-real-id',
  behanceId: '998877',
  title: 'ARCHE PERFUME /BRAND IDENTITY & PACKAGING',
  url: 'https://behance.net/gallery/998877/Arche-Perfume',
  views: 520,
  appreciations: 64,
  comments: 7,
  userId: 'user-123',
  lastAnalyzedAt: new Date().toISOString(),
  isScheduled: true,
  analysisStatus: 'IDLE' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockDetailsA = {
  activeProject: mockProjectA,
  plan: 'PRO_STREAM' as const,
  tagBalance: 200,
  lastAnalyzedAt: new Date().toISOString(),
  tagsMatrix: [
    { tag: 'perfume', currentRank: 1, previousRank: 2, onChart: true },
    { tag: 'packaging design', currentRank: 3, previousRank: 4, onChart: true },
  ],
};

const mockProjectB = {
  id: 'fintech-crypto-app-id',
  behanceId: '112233',
  title: 'Fintech Crypto Mobile App UI/UX',
  url: 'https://behance.net/gallery/112233/Fintech',
  views: 3100,
  appreciations: 420,
  comments: 31,
  userId: 'user-123',
  lastAnalyzedAt: new Date().toISOString(),
  isScheduled: false,
  analysisStatus: 'IDLE' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockDetailsB = {
  activeProject: mockProjectB,
  plan: 'PRO_STREAM' as const,
  tagBalance: 180,
  lastAnalyzedAt: new Date().toISOString(),
  tagsMatrix: [
    { tag: 'crypto app', currentRank: 4, previousRank: 8, onChart: true },
    { tag: 'fintech ui', currentRank: 2, previousRank: 3, onChart: true },
  ],
};

describe('Dashboard Demo to Real Project Switching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (analyticsService.previewImport as Mock).mockResolvedValue({state:'ready',id:'quote',owner:'user-123',url:mockProjectA.url,behanceId:mockProjectA.behanceId,title:'Test',phrases:['perfume'],balance:4,cost:1,expiresAt:Date.now()+600000});
    localStorage.setItem('onboarding_complete', 'true');
    (analyticsService.getUserProjects as Mock).mockResolvedValue([mockProjectA, mockProjectB]);
    (analyticsService.getProjectDetails as Mock).mockImplementation((id: string) => {
      if (id === mockProjectB.id) return Promise.resolve(mockDetailsB);
      return Promise.resolve(mockDetailsA);
    });
    (analyticsService.getProjectHistory as Mock).mockResolvedValue({
      perfume: [{ date: '2026-03-01', rank: 1 }],
      'crypto app': [{ date: '2026-03-01', rank: 4 }],
    });
  });

  describe('report to case audit', () => {
    const take = vi.fn();
    function ReportRoutes() {
      const workspace = useCaseWorkspace();
      const location = useLocation();
      const navigate = useNavigate();
      return <CaseWorkspace.Provider value={workspace}>
        {location.pathname === '/' ?
          <Dashboard onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()} /> :
          <>
            <output>{JSON.stringify(location)}</output>
            <MonitoredCase en disabled={false} replacing={!!workspace.reportCase} onSelectCase={take}/>
          </>}
        <button onClick={()=>navigate(-1)}>Back</button>
        <button onClick={()=>navigate(1)}>Forward</button>
      </CaseWorkspace.Provider>;
    }
    function openReport() {
      localStorage.setItem('token','qa-report');
      take.mockClear();
      return render(
        <MemoryRouter>
          <CaseOwner.Provider value={{epoch:1,owner:'account:user-123',suspended:false}}>
            <ThemeContext.Provider value={{ theme:'dark', toggleTheme:vi.fn() }}>
              <AuthContext.Provider value={mockAuthContextValue}>
                <ToastProvider><ReportRoutes/><ConfirmModal/><ToastContainer/></ToastProvider>
              </AuthContext.Provider>
            </ThemeContext.Provider>
          </CaseOwner.Provider>
        </MemoryRouter>
      );
    }
    it('preselects only the open report, requires confirmation, returns to it without replaying on Forward', async () => {
      const tags = ['crypto app','fintech ui','foreign'].map((name,i)=>({
        projectId:i===2?mockProjectA.id:mockProjectB.id,tag:{name},
      }));
      (analyticsService.getProjectDetails as Mock).mockResolvedValueOnce(mockDetailsA)
        .mockResolvedValue({...mockDetailsB,activeProject:{...mockProjectB,tags}});
      openReport();
      await screen.findByText('#perfume');
      fireEvent.click(screen.getAllByText(/Fintech Crypto Mobile App/i)[0]);
      await screen.findByText('#crypto app');
      const calls = vi.mocked(analyticsService.getUserProjects).mock.calls.length;
      fireEvent.click(screen.getByText('Проверить этот кейс'));
      expect(await screen.findByText(mockProjectB.title+' · '+mockProjectB.behanceId)).toHaveFocus();
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
      const route = JSON.parse(screen.getByText(/"pathname":/).textContent!);
      expect(route).toMatchObject({pathname:'/behance-project-audit',search:'',hash:'',state:{reportKey:'default'}});
      expect(Object.keys(route.state)).toEqual(['reportKey']);
      expect(screen.queryByText('foreign')).toBeNull();
      expect(take).not.toHaveBeenCalled();
      expect(screen.getByText(/Replaces the whole form/)).toBeInTheDocument();
      fireEvent.click(screen.getByText('fintech ui'));
      fireEvent.click(screen.getByText(/Use title and selected tags/));
      expect(take).toHaveBeenCalledWith(expect.objectContaining({title:mockProjectB.title,tags:'fintech ui',example:false}));
      expect(analyticsService.getUserProjects).toHaveBeenCalledTimes(calls);
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText('Back'));
      await screen.findByText('#crypto app');
      expect(analyticsService.getProjectDetails).toHaveBeenLastCalledWith(mockProjectB.id);
      fireEvent.click(screen.getByText('Forward'));
      expect(await screen.findByText('Choose from monitoring')).toBeInTheDocument();
      expect(screen.getByText(/report preview has expired/)).toBeInTheDocument();
      expect(screen.getByText('return to monitoring')).toHaveAttribute('href','/');
    });
    it('guards a draft of search ideas before switching projects', async () => {
      openReport();
      fireEvent.click(await screen.findByText('Подобрать поисковые фразы'));
      const field = screen.getByLabelText(/^Услуги/);
      fireEvent.change(field, {target:{value:'my service'}});
      fireEvent.click(screen.getAllByText(/Fintech Crypto Mobile App/i)[0]);
      fireEvent.click(await screen.findByText('Остаться'));
      expect(field).toHaveValue('my service');
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
    });
    it('protects unsent tags and rejects a replaced session', async () => {
      openReport();
      fireEvent.click(await screen.findByText(/Добавить тег/));
      const input = screen.getByPlaceholderText(i18n.t('modals.addProject.hybridTagPlaceholder'));
      fireEvent.change(input,{target:{value:'my draft'}});
      fireEvent.click(screen.getByText('Проверить этот кейс'));
      expect(input).toHaveValue('my draft');
      expect(screen.getByText(/Завершите добавление тегов/)).toBeInTheDocument();
      fireEvent.change(input,{target:{value:''}});
      localStorage.setItem('token','qa-other');
      fireEvent.click(screen.getByText('Проверить этот кейс'));
      expect(screen.getByText(/Сессия изменилась/)).toBeInTheDocument();
      expect(take).not.toHaveBeenCalled();
    });
    it('rejects project details for a different owner', async () => {
      (analyticsService.getProjectDetails as Mock).mockResolvedValueOnce({
        ...mockDetailsA, activeProject:{...mockProjectA,userId:'other'},
      });
      openReport();
      await screen.findByText('#perfume');
      expect(screen.queryByText('Проверить этот кейс')).toBeNull();
    });
  });

  describe('first import', () => {
    function showImport(status: 'PENDING' | 'PROCESSING' | 'FAILED', saved = false) {
      const project = {
        ...mockProjectA, title: 'Importing...', analysisStatus: status,
        lastAnalyzedAt: saved ? mockProjectA.lastAnalyzedAt : null,
      };
      (analyticsService.getUserProjects as Mock).mockResolvedValue([project]);
      (analyticsService.getProjectDetails as Mock).mockResolvedValue({
        ...mockDetailsA, activeProject: project, status, lastAnalyzedAt: project.lastAnalyzedAt,
        tagsMatrix: saved ? mockDetailsA.tagsMatrix : [],
      });
      (analyticsService.getProjectHistory as Mock).mockResolvedValue(saved ? { perfume: [{ date: '2026-03-01', rank: 1 }] } : {});
      render(
        <MemoryRouter>
          <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
            <AuthContext.Provider value={mockAuthContextValue}>
              <ToastProvider>
                <Dashboard onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()} />
              </ToastProvider>
            </AuthContext.Provider>
          </ThemeContext.Provider>
        </MemoryRouter>
      );
    }

    it('keeps the import form hidden on timeout and retries only the reads once', async () => {
      (analyticsService.getUserProjects as Mock).mockRejectedValueOnce({ code: 'ETIMEDOUT' });
      showImport('PROCESSING', true);
      expect(await screen.findByRole('alert')).toHaveTextContent('Сервер не ответил вовремя.');
      expect(screen.queryByRole('textbox')).toBeNull();
      const retry = screen.getByRole('button', { name: 'Обновить данные' });
      fireEvent.click(retry);
      expect(retry).toBeDisabled();
      fireEvent.click(retry);
      expect(await screen.findByText('#perfume')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(analyticsService.getUserProjects).toHaveBeenCalledTimes(2);
      expect(analyticsService.getProjectDetails).toHaveBeenCalledTimes(1);
      expect(analyticsService.importCase).not.toHaveBeenCalled();
    });

    it('allows one slow poll at a time and keeps measured ranks after a network error', async () => {
      vi.useFakeTimers();
      try {
        await act(async () => { showImport('PROCESSING', true); });
        expect(screen.getByText('#perfume')).toBeInTheDocument();
        let reject!: (reason: unknown) => void;
        (analyticsService.getProjectHistory as Mock).mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
        await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
        expect(analyticsService.getProjectHistory).toHaveBeenCalledTimes(2);
        await act(async () => { reject({ code: 'ERR_NETWORK' }); });
        expect(screen.getByRole('alert')).toHaveTextContent('Проверьте соединение');
        expect(screen.getByText('#perfume')).toBeInTheDocument();
        await act(async () => { await vi.advanceTimersByTimeAsync(6_000); });
        expect(analyticsService.getProjectHistory).toHaveBeenCalledTimes(2);
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Обновить данные' })); });
        expect(screen.queryByRole('alert')).toBeNull();
        expect(analyticsService.getProjectHistory).toHaveBeenCalledTimes(3);
        expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('does not save chart settings when a manual retry discovers the completed first scan', async () => {
      vi.useFakeTimers();
      try {
        await act(async () => { showImport('PROCESSING'); });
        (analyticsService.getProjectHistory as Mock).mockRejectedValueOnce({ code: 'ERR_NETWORK' });
        await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
        (analyticsService.getProjectDetails as Mock).mockResolvedValueOnce({ ...mockDetailsA, status: 'IDLE' });
        (analyticsService.getUserProjects as Mock).mockResolvedValueOnce([mockProjectA]);
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Обновить данные' })); });
        expect(screen.getByText('#perfume')).toBeInTheDocument();
        expect(analyticsService.toggleAllTagsOnChart).not.toHaveBeenCalled();
        expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
        expect(analyticsService.importCase).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it.each(['preview', 'confirmation'])('handles legacy servers privately at %s and keeps the link editable', async stage => {
      (analyticsService.getUserProjects as Mock).mockResolvedValueOnce([]);
      const method = stage === 'preview' ? analyticsService.previewImport : analyticsService.importCase;
      (method as Mock).mockRejectedValueOnce({
        isAxiosError: true, response: { status: 409, data: { code: 'PROJECT_IN_ANOTHER_ACCOUNT', message: 'private details' } },
      });
      showImport('PENDING');
      const input = await screen.findByPlaceholderText(/gallery\/19824219/);
      fireEvent.change(input, { target: { value: mockProjectA.url } });
      fireEvent.submit(input.closest('form')!);
      if (stage === 'confirmation') fireEvent.click(await screen.findByText('Подтвердить списание · 1'));
      expect(await screen.findByText("Обновите список проектов")).toBeVisible();
      expect(screen.queryByText(/другой аккаунт/)).toBeNull();
      expect(screen.getByRole('alert')).toHaveTextContent('Проверки не списаны');
      expect(screen.queryByText('private details')).toBeNull();
      expect(screen.queryByText(/Пересчитать|Подтвердить списание/)).toBeNull();
      fireEvent.click(screen.getByText('Изменить ссылку'));
      expect(input).toHaveValue(mockProjectA.url);
      expect(analyticsService.importCase).toHaveBeenCalledTimes(stage === 'preview' ? 0 : 1);
    });

    it('keeps retry available for a different conflict and can calculate again', async () => {
      (analyticsService.getUserProjects as Mock).mockResolvedValueOnce([]);
      (analyticsService.previewImport as Mock).mockRejectedValueOnce({
        isAxiosError: true, response: { status: 409, data: { message: 'Проект уже проверяется.' } },
      });
      showImport('PENDING');
      const input = await screen.findByPlaceholderText(/gallery\/19824219/);
      fireEvent.change(input, { target: { value: mockProjectA.url } });
      fireEvent.submit(input.closest('form')!);
      expect(await screen.findByRole('alert')).toHaveTextContent('Проект уже проверяется.');
      expect(screen.queryByText(/другой аккаунт/)).toBeNull();
      fireEvent.click(screen.getByText('Пересчитать'));
      expect(await screen.findByText('Подтвердить списание · 1')).toBeVisible();
      expect(analyticsService.importCase).not.toHaveBeenCalled();
    });

    it('leaves the draft in the form when the user declines a quote',async()=>{
      (analyticsService.getUserProjects as Mock).mockResolvedValueOnce([]);
      showImport('PENDING');
      const input=await screen.findByPlaceholderText(/gallery\/19824219/);
      fireEvent.change(input,{target:{value:mockProjectA.url}});
      fireEvent.submit(input.closest('form')!);
      await screen.findByText('Подтвердить списание · 1');
      expect(analyticsService.importCase).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText('Вернуться к редактированию'));
      expect(input).toHaveValue(mockProjectA.url);
      expect(analyticsService.importCase).not.toHaveBeenCalled();
    });

    it('checks the project list instead of repeating an import whose response was lost', async () => {
      (analyticsService.getUserProjects as Mock).mockResolvedValueOnce([]);
      (analyticsService.importCase as Mock).mockRejectedValueOnce({ code: 'ECONNABORTED' });
      showImport('PROCESSING', true);
      const input = await screen.findByPlaceholderText(/gallery\/19824219/);
      fireEvent.change(input, { target: { value: mockProjectA.url } });
      fireEvent.submit(input.closest('form')!);
      fireEvent.click(await screen.findByText('Подтвердить списание · 1'));
      expect(await screen.findByRole('alert')).toHaveTextContent('Возможно, запрос уже принят');
      expect(input).toHaveValue(mockProjectA.url);
      fireEvent.click(screen.getByRole('button', { name: 'Обновить данные' }));
      expect(await screen.findByText('#perfume')).toBeInTheDocument();
      expect(analyticsService.importCase).toHaveBeenCalledTimes(1);
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
    });

    it('does not show instructions until the initial project list is available', async () => {
      localStorage.removeItem('onboarding_complete');
      let finish!: (value: never[]) => void;
      const pending = new Promise<never[]>(resolve => { finish = resolve; });
      (analyticsService.getUserProjects as Mock).mockReturnValueOnce(pending);
      showImport('PENDING');
      await waitFor(() => expect(analyticsService.getUserProjects).toHaveBeenCalled());
      expect(screen.queryByText(i18n.t('onboarding.step1.p'))).toBeNull();
      await act(async () => { finish([]); });
      expect(await screen.findByText(i18n.t('onboarding.step1.p'))).toBeInTheDocument();
    });

    it.each(['ru', 'en'])('keeps a failed first import distinct from an empty report in %s', async language => {
      await i18n.changeLanguage(language);
      try {
        (analyticsService.importCase as Mock).mockReturnValueOnce(new Promise(() => {}));
        showImport('FAILED');
        const retry = await screen.findByRole('button', { name: language === 'ru' ? 'Повторить загрузку' : 'Retry import' });
        expect(screen.getByRole('heading', { name: /Не удалось загрузить|Could not load/ })).toBeInTheDocument();
        expect(screen.queryByText('Importing...')).toBeNull();
        expect(screen.queryByText(/Ниже показаны результаты|Showing results from/)).toBeNull();
        expect(screen.queryByText(/Вне ТОП-100|Outside Top 100/i)).toBeNull();
        expect(screen.queryByText('У этого кейса пока нет тегов')).toBeNull();
        expect(analyticsService.importCase).not.toHaveBeenCalled();
        fireEvent.click(retry);
        fireEvent.click(await screen.findByText(language==='ru'?'Подтвердить списание · 1':'Confirm and use · 1'));
        expect(retry).toBeDisabled();
        fireEvent.click(retry);
        expect(analyticsService.importCase).toHaveBeenCalledExactlyOnceWith('quote',1);
        expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      } finally {
        await act(async () => { await i18n.changeLanguage('ru'); });
      }
    });

    it.each(['PENDING', 'PROCESSING'] as const)('does not enable another import while %s', async status => {
      showImport(status);
      expect(await screen.findByText('Загружаем проект с Behance')).toBeInTheDocument();
      expect(screen.queryByText('Повторить загрузку')).toBeNull();
      expect(screen.queryByText('У этого кейса пока нет тегов')).toBeNull();
      expect(analyticsService.importCase).not.toHaveBeenCalled();
    });

    it('preserves previous measurements when a later attempt fails', async () => {
      showImport('FAILED', true);
      expect(await screen.findByText('#perfume')).toBeInTheDocument();
      expect((await screen.findByText(/Ниже показаны результаты/)).querySelector('time'))
        .toHaveAttribute('datetime', mockProjectA.lastAnalyzedAt);
      expect(screen.queryByText('Повторить загрузку')).toBeNull();
    });
  });

  describe('automatic scan availability', () => {
    function showSchedule(balance: number, options: {
      scheduled?: boolean; count?: number; empty?: boolean; stale?: boolean; status?: 'IDLE' | 'FAILED' | 'PROCESSING'; date?: string;
    } = {}) {
      const status = options.status ?? 'IDLE';
      const project = { ...mockProjectA, isScheduled: options.scheduled ?? true, analysisStatus: status };
      (analyticsService.getUserProjects as Mock).mockResolvedValue([project]);
      (analyticsService.getProjectDetails as Mock).mockResolvedValue({
        ...mockDetailsA, status, activeProject: options.stale ? mockProjectB : project, tagBalance: balance,
        lastAnalyzedAt: options.date ?? mockDetailsA.lastAnalyzedAt,
        tagsMatrix: options.empty ? [] : options.count ? Array.from({ length: options.count }, (_, i) => ({
          tag: 'tag-' + i, currentRank: i + 1, onChart: i === 0,
        })) : mockDetailsA.tagsMatrix.map((row, i) => ({ ...row, onChart: i === 0 })),
      });
      render(
        <MemoryRouter>
          <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
            <AuthContext.Provider value={mockAuthContextValue}>
              <ToastProvider>
                <ConfirmModal />
                <Dashboard onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()} />
              </ToastProvider>
            </AuthContext.Provider>
          </ThemeContext.Provider>
        </MemoryRouter>
      );
    }

    it('shows a real project time and a 34/10 shortfall before any manual scan, even without a schedule', async () => {
      const date = '2024-10-19T13:35:00.000Z';
      showSchedule(10, { scheduled: false, date, count: 34 });
      const heading = await screen.findByText(/Последняя успешная проверка проекта/);
      expect(heading.querySelector('time')).toHaveAttribute('datetime', date);
      expect(screen.getByText(/Данные старше интервала/)).toHaveTextContent('24 ч');
      const scan = screen.getByRole('button', { name: 'ОБНОВИТЬ ПОЗИЦИИ' });
      expect(scan).toBeDisabled();
      expect(scan).toHaveAccessibleDescription(/нужно 34, доступно 10.*24/);
      fireEvent.click(scan);
      expect(screen.getByText('Загрузить теги проекта')).toBeDisabled();
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      expect(analyticsService.importCase).not.toHaveBeenCalled();
    });

    it('sends only reviewed active tags with the displayed revision, without deleting tags', async () => {
      (analyticsService.analyzeSelected as Mock).mockResolvedValue({ success: true });
      showSchedule(64, { count: 275 });
      fireEvent.click(await screen.findByText('Проверить только выбранные теги'));
      fireEvent.click(screen.getByLabelText('tag-14'));
      fireEvent.click(screen.getByText('Проверить выбор'));
      expect(analyticsService.analyzeSelected).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText(/Запустить проверку · списать 1/));
      await waitFor(() => expect(analyticsService.analyzeSelected).toHaveBeenCalledExactlyOnceWith(
        mockProjectA.id, ['tag-14'], mockProjectA.updatedAt,
      ));
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      expect(analyticsService.removeTagFromProject).not.toHaveBeenCalled();
    });

    it('restores a filtered list, allows cancellation and only scans after a separate click', async () => {
      showSchedule(1);
      const search = await screen.findByRole('textbox', { name: 'Поиск по тегам...' });
      fireEvent.change(search, { target: { value: 'nothing' } });
      expect(screen.queryByText('#perfume')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Выбрать теги для мониторинга' }));
      expect(screen.getByRole('heading', { name: /Список тегов кейса/ })).toHaveFocus();
      expect(search).toHaveValue('');
      expect(analyticsService.toggleAllTagsOnChart).not.toHaveBeenCalled();
      const stop = screen.getByRole('button', { name: 'Исключить #perfume из мониторинга' });
      fireEvent.click(stop);
      expect(screen.getByText(/История сохранится/)).toHaveTextContent('Останется активных тегов — 1');
      fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
      expect(analyticsService.removeTagFromProject).not.toHaveBeenCalled();
      fireEvent.click(stop);
      fireEvent.click(screen.getByRole('button', { name: 'Исключить' }));
      await waitFor(() => expect(stop).not.toBeInTheDocument());
      expect(analyticsService.removeTagFromProject).toHaveBeenCalledExactlyOnceWith(mockProjectA.id, 'perfume');
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      expect(analyticsService.toggleAutoUpdate).not.toHaveBeenCalled();
      const scan = screen.getByRole('button', { name: 'ОБНОВИТЬ ПОЗИЦИИ' });
      expect(scan).toHaveAccessibleDescription(/нужно 1, доступно 1/);
      fireEvent.click(scan);
      expect(analyticsService.analyzeProject).toHaveBeenCalledExactlyOnceWith(mockProjectA.id);
      expect(await screen.findByText(/ещё не завершена/)).toBeInTheDocument();
    });

    it('offers top-up at zero without suggesting removal of every tag', async () => {
      await i18n.changeLanguage('en');
      try {
        showSchedule(0);
        const scan = await screen.findByRole('button', { name: 'UPDATE RANKINGS' });
        expect(scan).toBeDisabled();
        expect(scan).toHaveAccessibleDescription(/needs 2 checks.*You have 0.*need 2 more/);
        expect(screen.queryByText('Review tracked tags')).toBeNull();
        expect(screen.getByText(i18n.t('dashboard.dialogs.fuelConfirm'))).toBeInTheDocument();
        expect(screen.getByText(/Last successful project scan/)).toBeInTheDocument();
      } finally {
        await act(() => i18n.changeLanguage('ru'));
      }
    });

    it('uses the preview parser for costs, ignores duplicates and retains text until a valid request', async () => {
      showSchedule(3);
      fireEvent.click(await screen.findByText(/Добавить тег/));
      const input = screen.getByPlaceholderText(i18n.t('modals.addProject.hybridTagPlaceholder'));
      const submit = screen.getByRole('button', { name: /Запустить проверку · списать/ });
      fireEvent.change(input, { target: { value: '#Perfume, packaging   DESIGN' } });
      expect(submit).toBeDisabled();
      const over = '1. Poster\t#Packaging design|2. Textile';
      fireEvent.change(input, { target: { value: over } });
      expect(submit).toHaveAccessibleDescription(/нужно 4, доступно 3.*ещё 1/);
      expect(submit).toBeDisabled();
      fireEvent.submit(input.closest('form')!);
      expect(input).toHaveValue(over);
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      fireEvent.change(input, { target: { value: '1. Poster|#POSTER; #Perfume' } });
      expect(submit).toHaveAccessibleDescription(/нужно 3, доступно 3/);
      fireEvent.click(submit);
      expect(analyticsService.analyzeProject).toHaveBeenCalledExactlyOnceWith(mockProjectA.id, ['poster']);
      expect(await screen.findByText(/ещё не завершена/)).toBeInTheDocument();
    });

    it('counts hidden active tags and leaves the schedule on until the owner toggles it', async () => {
      showSchedule(1);
      const toggle = await screen.findByRole('button', { name: /АВТОПРОВЕРКА.*НЕ ХВАТАЕТ/ });
      expect(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(toggle).toHaveAccessibleDescription(/нужно 2, доступно 1/);
      expect(analyticsService.toggleAutoUpdate).not.toHaveBeenCalled();
      expect(analyticsService.analyzeProject).not.toHaveBeenCalled();
      fireEvent.click(toggle);
      await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'false'));
      expect(analyticsService.toggleAutoUpdate).toHaveBeenCalledExactlyOnceWith(mockProjectA.id, false);
      expect(toggle).not.toHaveAttribute('aria-describedby');
      expect(screen.queryByText(/сервис пропустит запуск/)).toBeNull();
    });

    it('keeps an existing report visible when a later scan failed and balance is low', async () => {
      showSchedule(0, { status: 'FAILED' });
      expect(await screen.findByText(/нужно 2, доступно 0/)).toBeInTheDocument();
      expect(screen.getByText('#perfume')).toBeInTheDocument();
    });

    it('explains why a measured project without active tags is skipped', async () => {
      showSchedule(0, { empty: true });
      const toggle = await screen.findByRole('button', { name: /АВТОПРОВЕРКА.*НЕТ АКТИВНЫХ ТЕГОВ/ });
      expect(toggle).toHaveAccessibleDescription(/загрузите.*из проекта/);
    });

    it('does not present an invalid date as the previous result', async () => {
      showSchedule(2, { status: 'FAILED', date: 'invalid' });
      await screen.findByText('#perfume');
      expect(screen.queryByText(/Ниже показаны результаты|Invalid Date/)).toBeNull();
    });

    it.each([
      { balance: 2, options: {}, reason: 'exact balance' },
      { balance: 0, options: { scheduled: false }, reason: 'disabled' },
      { balance: 0, options: { stale: true, status: 'FAILED' as const }, reason: 'mismatched project details' },
      { balance: 0, options: { status: 'PROCESSING' as const }, reason: 'running' },
    ])('avoids a false warning for $reason', async ({ balance, options }) => {
      showSchedule(balance, options);
      await screen.findByText('#perfume');
      expect(screen.queryByText(/сервис пропустит запуск/)).toBeNull();
      expect(screen.queryByText(/Ниже показаны результаты/)).toBeNull();
      expect(screen.getByRole('button', { name: /АВТОПРОВЕРКА:/ })).not.toHaveAttribute('aria-describedby');
    });
  });

  it('switches properly from Demo project to Real project and updates tags/metrics', async () => {
    render(
      <MemoryRouter>
        <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
          <AuthContext.Provider value={mockAuthContextValue}>
            <ToastProvider>
              <Dashboard
                onNavigatePricing={vi.fn()}
                onNavigateLegal={vi.fn()}
                logout={vi.fn()}
                initialDemo={false}
              />
            </ToastProvider>
          </AuthContext.Provider>
        </ThemeContext.Provider>
      </MemoryRouter>
    );

    // 1. Initially loaded with Real project A
    await waitFor(() => {
      expect(screen.getAllByText(/ARCHE PERFUME/i).length).toBeGreaterThan(0);
    });

    // 2. Click "⭐ Посмотреть на демо-проекте" in sidebar
    const demoButtons = screen.getAllByText(/демо-проект/i);
    fireEvent.click(demoButtons[0]);

    // 3. Verify we are now in Demo mode
    await waitFor(() => {
      expect(screen.getAllByText(/Smart Watch UI\/UX Design Case/i).length).toBeGreaterThan(0);
    });

    // 4. Now click back on real project in the sidebar
    const realProjectButtons = screen.getAllByText(/ARCHE PERFUME/i);
    fireEvent.click(realProjectButtons[0]);

    // 5. It should call getProjectDetails with the real project ID
    await waitFor(() => {
      expect(analyticsService.getProjectDetails).toHaveBeenCalledWith('arche-perfume-real-id');
    });

    // 6. Real project tags should be displayed and NOT smartwatch tags
    await waitFor(() => {
      expect(screen.getAllByText(/#perfume/i).length).toBeGreaterThan(0);
    });
  });

  it('never shows the previous report on a failed switch and ignores a late failure after switching back', async () => {
    await i18n.changeLanguage('en');
    try {
      render(
        <MemoryRouter>
          <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
            <AuthContext.Provider value={mockAuthContextValue}>
              <ToastProvider>
                <Dashboard onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()} />
              </ToastProvider>
            </AuthContext.Provider>
          </ThemeContext.Provider>
        </MemoryRouter>
      );
      await screen.findByText('#perfume');
      (analyticsService.getProjectDetails as Mock).mockRejectedValueOnce({ response: { status: 503 } });
      fireEvent.click(screen.getAllByText(/Fintech Crypto Mobile App/i)[0]);
      expect(await screen.findByRole('alert')).toHaveTextContent('BeRanked is temporarily unavailable.');
      expect(screen.queryByText('#perfume')).toBeNull();
      const menu = screen.getByRole('button', { name: 'My Projects' });
      fireEvent.click(menu);
      expect(menu).toHaveAttribute('aria-expanded', 'true');
      let reject!: (reason: unknown) => void;
      (analyticsService.getProjectDetails as Mock).mockReturnValueOnce(new Promise((_, fail) => { reject = fail; }));
      fireEvent.click(screen.getByRole('button', { name: 'Refresh data' }));
      fireEvent.click(screen.getAllByText(/ARCHE PERFUME/i)[0]);
      await screen.findByText('#perfume');
      await act(async () => { reject({ code: 'ERR_NETWORK' }); });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('#perfume')).toBeInTheDocument();
    } finally {
      await act(async () => { await i18n.changeLanguage('ru'); });
    }
  });

  it('switches cleanly between two different user projects without leaking stale state', async () => {
    render(
      <MemoryRouter>
        <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
          <AuthContext.Provider value={mockAuthContextValue}>
            <ToastProvider>
              <Dashboard
                onNavigatePricing={vi.fn()}
                onNavigateLegal={vi.fn()}
                logout={vi.fn()}
                initialDemo={false}
              />
            </ToastProvider>
          </AuthContext.Provider>
        </ThemeContext.Provider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/ARCHE PERFUME/i).length).toBeGreaterThan(0);
    });

    // Switch to Project B
    const projectBButtons = screen.getAllByText(/Fintech Crypto Mobile App/i);
    fireEvent.click(projectBButtons[0]);

    await waitFor(() => {
      expect(analyticsService.getProjectDetails).toHaveBeenCalledWith('fintech-crypto-app-id');
    });

    await waitFor(() => {
      expect(screen.getAllByText(/#crypto app/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/#fintech ui/i).length).toBeGreaterThan(0);
    });
  });

  it('exits demo mode properly when clicking + Новый проект', async () => {
    render(
      <MemoryRouter>
        <ThemeContext.Provider value={{ theme: 'dark', toggleTheme: vi.fn() }}>
          <AuthContext.Provider value={mockAuthContextValue}>
            <ToastProvider>
              <Dashboard
                onNavigatePricing={vi.fn()}
                onNavigateLegal={vi.fn()}
                logout={vi.fn()}
                initialDemo={false}
              />
            </ToastProvider>
          </AuthContext.Provider>
        </ThemeContext.Provider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/ARCHE PERFUME/i).length).toBeGreaterThan(0);
    });

    // Enter demo mode
    const demoButtons = screen.getAllByText(/демо-проект/i);
    fireEvent.click(demoButtons[0]);

    await waitFor(() => {
      expect(screen.getAllByText(/Smart Watch UI\/UX Design Case/i).length).toBeGreaterThan(0);
    });

    // Click + Новый проект
    const addProjectBtn = screen.getAllByText(/НОВЫЙ ПРОЕКТ/i)[0];
    fireEvent.click(addProjectBtn);

    // Should display AddProjectView (has Behance case URL input)
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/behance\.net\/gallery/i)).toBeDefined();
    });
  });
  it.each(["refresh", "reimport"] as const)("ignores a pending %s response from the previous account", async (action) => {
    localStorage.setItem("token", "session-a");
    let finishAction: (value: typeof mockProjectA) => void = () => {};
    const pending = new Promise<typeof mockProjectA>(resolve => { finishAction = resolve; });
    if (action === "refresh") (analyticsService.analyzeProject as Mock).mockReturnValueOnce(pending);
    else (analyticsService.importCase as Mock).mockReturnValueOnce(pending);
    (analyticsService.getUserProjects as Mock).mockResolvedValue([mockProjectA]);
    const view = (account = mockAuthContextValue) => <MemoryRouter>
      <ThemeContext.Provider value={{theme:"dark", toggleTheme:vi.fn()}}>
        <AuthContext.Provider value={account}><ToastProvider>
          <Dashboard onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()} />
        </ToastProvider></AuthContext.Provider>
      </ThemeContext.Provider>
    </MemoryRouter>;
    const {rerender} = render(view());
    await waitFor(() => expect(screen.getByText("#perfume")).toBeInTheDocument());
    fireEvent.click(screen.getByText(action === "refresh" ? "ОБНОВИТЬ ПОЗИЦИИ" : "Загрузить теги проекта"));
    if(action!=="refresh") fireEvent.click(await screen.findByText("Подтвердить списание · 1"));
    expect(action === "refresh" ? analyticsService.analyzeProject : analyticsService.importCase).toHaveBeenCalled();
    localStorage.setItem("token", "session-b");
    (analyticsService.getUserProjects as Mock).mockResolvedValue([mockProjectB]);
    rerender(view({...mockAuthContextValue, user:"account-b", profile:{...mockAuthContextValue.profile, id:"account-b", email:"b@example.com"}}));
    await waitFor(() => expect(screen.getByText("#crypto app")).toBeInTheDocument());
    await act(async () => { finishAction(mockProjectA); await pending; });
    expect(screen.getByText("#crypto app")).toBeInTheDocument();
    expect(screen.queryByText("#perfume")).not.toBeInTheDocument();
    expect(screen.queryByText(/ARCHE PERFUME/)).not.toBeInTheDocument();
    expect(screen.getByText("ОБНОВИТЬ ПОЗИЦИИ").closest("button")).not.toBeDisabled();
    localStorage.removeItem("token");
  });

});
