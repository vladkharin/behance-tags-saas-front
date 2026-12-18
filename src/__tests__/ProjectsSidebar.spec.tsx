import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProjectsSidebar } from '../components/dashboard/ProjectsSidebar';
import { ThemeContext } from '../context/ThemeContextInstance';

const mockThemeContext = {
  theme: 'dark' as const,
  toggleTheme: vi.fn(),
};

const mockProjects = [
  {
    id: 'proj-1',
    behanceId: '12345',
    title: 'Awesome 3D Animation Case',
    url: 'https://behance.net/gallery/12345/3D',
    views: 1200,
    appreciations: 150,
    comments: 12,
    userId: 'u1',
    lastAnalyzedAt: new Date().toISOString(),
    isScheduled: true,
    analysisStatus: 'IDLE' as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe('ProjectsSidebar Component', () => {
  it('renders projects sidebar with project list and demo button', () => {
    const onSelectProject = vi.fn();
    const onAddProject = vi.fn();
    const onTryDemo = vi.fn();
    const onCloseMobile = vi.fn();

    render(
      <ThemeContext.Provider value={mockThemeContext}>
        <ProjectsSidebar
          isDemoMode={false} isAddingNew={false} isOpenMobile={false}
          onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()}
          projects={mockProjects}
          selectedProjectId="proj-1"
          onSelectProject={onSelectProject}
          onAddNewProject={onAddProject}
          onTryDemo={onTryDemo}
          onCloseMobile={onCloseMobile}
          userPlan="PRO_STREAM"
          maxProjects={10}
        />
      </ThemeContext.Provider>
    );

    for (const [label, href] of [["Аудит кейса", "/behance-project-audit"], ["Мастерская","/behance-project-audit#workshop"]]) {
      const links = screen.getAllByRole("link", {name:label + " (новая вкладка)"});
      for (const link of links) {
        expect(link).toHaveAttribute("href",href);
        expect(link).toHaveAttribute("target","_blank");
        expect(link).toHaveAttribute("rel","noopener noreferrer");
      }
    }
    expect(screen.getAllByText(/Awesome 3D Animation Case/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/демо-проект/i).length).toBeGreaterThan(0);
  });

  it('triggers onTryDemo when clicking the demo showcase button', () => {
    const onSelectProject = vi.fn();
    const onAddProject = vi.fn();
    const onTryDemo = vi.fn();
    const onCloseMobile = vi.fn();

    render(
      <ThemeContext.Provider value={mockThemeContext}>
        <ProjectsSidebar
          isDemoMode={false} isAddingNew={false} isOpenMobile={false}
          onNavigatePricing={vi.fn()} onNavigateLegal={vi.fn()} logout={vi.fn()}
          projects={mockProjects}
          selectedProjectId="proj-1"
          onSelectProject={onSelectProject}
          onAddNewProject={onAddProject}
          onTryDemo={onTryDemo}
          onCloseMobile={onCloseMobile}
          userPlan="FREE"
          maxProjects={1}
        />
      </ThemeContext.Provider>
    );

    const demoBtn = screen.getAllByText(/демо-проект/i)[0];
    fireEvent.click(demoBtn);
    expect(onTryDemo).toHaveBeenCalled();
  });
});
