import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TagsMatrix } from '../components/dashboard/TagsMatrix';
import { ThemeContext } from '../context/ThemeContextInstance';
import { ToastProvider } from '../context/ToastContext';

const mockThemeContext = {
  theme: 'dark' as const,
  toggleTheme: vi.fn(),
};

const mockTags = [
  { tag: 'motion design', currentRank: 1, bestRank: 1, previousRank: 2, rankDelta: 1, onChart: true },
  { tag: '3d animation', currentRank: 2, bestRank: 2, previousRank: 3, rankDelta: 1, onChart: true },
  { tag: 'blender 3d', currentRank: 45, bestRank: 40, previousRank: 50, rankDelta: 5, onChart: false },
];

describe('TagsMatrix Component', () => {
  it('renders tags matrix table with filters and tags count', () => {
    const onToggleTagOnChart = vi.fn();
    const onRemoveTag = vi.fn();
    const onToggleAllOnChart = vi.fn();
    const onAddCustomTags = vi.fn();

    render(
      <ToastProvider>
        <ThemeContext.Provider value={mockThemeContext}>
          <TagsMatrix
            tags={mockTags}
            visibleTags={[]} tagColors={{}} activeFilter="all" isDemoMode={false} isBusy={false} onFocusTag={vi.fn()}
            projectTitle="Coffee logo design"
            hasCustomTags={true}
            onAddCustomTags={onAddCustomTags}
            getTrend={() => 0}
            onToggleTag={onToggleTagOnChart}
            onRemoveTag={onRemoveTag}
            onToggleAllTags={onToggleAllOnChart}
          />
        </ThemeContext.Provider>
      </ToastProvider>
    );

    expect(screen.getByText('#motion design')).toBeInTheDocument();
    expect(screen.getByText('#3d animation')).toBeInTheDocument();
    expect(screen.getByText('#blender 3d')).toBeInTheDocument();
  });

  it('stages reviewed ideas without any charge until the explicit submit', () => {
    const onToggleTagOnChart = vi.fn();
    const onRemoveTag = vi.fn();
    const onToggleAllOnChart = vi.fn();
    const onAddCustomTags = vi.fn();

    render(
      <ToastProvider>
        <ThemeContext.Provider value={mockThemeContext}>
          <TagsMatrix
            tags={mockTags}
            visibleTags={[]} tagColors={{}} activeFilter="all" isDemoMode={false} isBusy={false} onFocusTag={vi.fn()}
            projectTitle="Coffee logo design"
            hasCustomTags={true}
            onAddCustomTags={onAddCustomTags}
            getTrend={() => 0}
            onToggleTag={onToggleTagOnChart}
            onRemoveTag={onRemoveTag}
            onToggleAllTags={onToggleAllOnChart}
          />
        </ThemeContext.Provider>
      </ToastProvider>
    );

    fireEvent.click(screen.getByText("Подобрать поисковые фразы"));
    fireEvent.change(screen.getByLabelText(/^Услуги/), {target:{value:"брендбук"}});
    fireEvent.change(screen.getByLabelText(/^Ниши/), {target:{value:"ресторана"}});
    fireEvent.click(screen.getByLabelText("брендбук ресторана"));
    fireEvent.click(screen.getByText(/В редактор/));
    expect(onAddCustomTags).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Свои поисковые фразы")).toHaveValue("брендбук ресторана");
    fireEvent.click(screen.getByText(/Запустить проверку · списать 4/));
    expect(onAddCustomTags).toHaveBeenCalledWith("брендбук ресторана");
  });
});

it('separates unmeasured tags from a confirmed absence in the top 100', () => {
  const props = {
    tags: [
      {tag:'unmeasured', currentRank:null, previousRank:null, onChart:false},
      {tag:'confirmed-absent', currentRank:-1, previousRank:null, onChart:false},
      {tag:'page-five', currentRank:45, previousRank:null, onChart:false},
    ],
    visibleTags:[], tagColors:{}, hasCustomTags:false, isDemoMode:false, isBusy:false,
    onToggleTag:vi.fn(), onToggleAllTags:vi.fn(), onAddCustomTags:vi.fn(), onFocusTag:vi.fn(),
  };
  const wrap = (filter:'all'|'lost') => <ToastProvider><ThemeContext.Provider value={mockThemeContext}><TagsMatrix {...props} activeFilter={filter} /></ThemeContext.Provider></ToastProvider>;
  const {rerender} = render(wrap('all'));
  expect(screen.getByText('Ещё не проверено')).toBeInTheDocument();
  expect(screen.getByText('—')).toBeInTheDocument();
  expect(screen.getByText('>100')).toBeInTheDocument();
  rerender(wrap('lost'));
  expect(screen.queryByText('#unmeasured')).not.toBeInTheDocument();
  expect(screen.queryByText('#page-five')).not.toBeInTheDocument();
  expect(screen.getByText('#confirmed-absent')).toBeInTheDocument();
});
