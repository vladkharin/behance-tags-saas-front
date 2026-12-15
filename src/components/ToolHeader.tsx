import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContextInstance";
import { useAuth } from "../hooks/useAuth";
import { Icon } from "./toolIcons";
import "../styles/tag-generator.css";

const tools = [
  { id: "titles", to: "/behance-title-generator", ru: "Названия", en: "Title generator" },
  { id: "description", to: "/behance-description-generator", ru: "Описание", en: "Description" },
  { id: "cover", to: "/behance-cover-checker", ru: "Обложка", en: "Cover" },
  { id: "tags", to: "/behance-tag-generator", ru: "Подбор тегов", en: "Tag generator" },
  { id: "audit", to: "/behance-project-audit", ru: "Аудит", en: "Audit" },
  { id: "competitors", to: "/behance-competitor-analysis", ru: "Сравнение", en: "Compare" },
] as const;

export function ToolHeader({ en, current = "tags" }: { en: boolean; current?: typeof tools[number]["id"] }) {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    // The compact menu follows the toggle visually but precedes it in the tab order.
    if (open) nav.current?.querySelector("a")?.focus({ preventScroll: true });
  }, [open]);
  return (
    <header className="tg-header" onKeyDown={e => {
      if (e.key === "Escape" && open) { setOpen(false); menuToggle.current?.focus(); }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="tg-width tg-topbar">
        <Link className="tg-brand" to="/"><span aria-hidden="true">B</span>BeRanked</Link>
        <nav ref={nav} id="tg-nav" data-open={open} aria-label={en ? "Tools" : "Инструменты"}
          onClick={event => { if ((event.target as Element).closest("a")) setOpen(false); }}>
          {tools.map(tool => current === tool.id
            ? <a key={tool.id} aria-current="page" href="#tg-editor">{en ? tool.en : tool.ru}</a>
            : <Link key={tool.id} to={tool.to}>{en ? tool.en : tool.ru}</Link>)}
          <Link to="/tags">{en ? "Tag catalog" : "Каталог тегов"}</Link>
          <Link to="/guides">{en ? "Guides" : "Гайды"}</Link>
          <Link to="/demo" aria-label={en ? "Rank tracking demo" : "Демо мониторинга"}>{en ? "Demo" : "Демо"}</Link>
        </nav>
        <div className="tg-tools">
          <button onClick={() => void i18n.changeLanguage(en ? "ru" : "en")}>{en ? "RU" : "EN"}</button>
          <button onClick={toggleTheme} aria-label={en ? "Switch theme" : "Переключить тему"}>
            <Icon name={theme === "light" ? "moon" : "sun"} />
          </button>
          <Link className="tg-login" to={isAuthenticated ? "/" : "/auth"}>
            {isAuthenticated ? (en ? "Dashboard" : "В кабинет") : (en ? "Log in" : "Войти")} <Icon name="up" />
          </Link>
          <button className="tg-menu" ref={menuToggle} aria-expanded={open} aria-controls="tg-nav"
            aria-label={en ? "Menu" : "Меню"} onClick={() => setOpen(!open)}>
            <Icon name={open ? "cross" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
