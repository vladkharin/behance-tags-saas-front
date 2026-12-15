import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../context/ThemeContextInstance";
import { useAuth } from "../hooks/useAuth";
import { Icon } from "./toolIcons";
import "../styles/tag-generator.css";

export function ToolHeader({ en, current = "tags" }: { en: boolean; current?: "titles" | "tags" | "description" | "cover" }) {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="tg-header" onKeyDown={e => {
      if (e.key === "Escape" && open) { setOpen(false); menuToggle.current?.focus(); }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="tg-width tg-topbar">
        <Link className="tg-brand" to="/"><span aria-hidden="true">B</span>BeRanked</Link>
        <nav id="tg-nav" data-open={open} aria-label={en ? "Tools" : "Инструменты"}>
          {current === "titles"
            ? <a aria-current="page" href="#tg-editor" onClick={() => setOpen(false)}>{en ? "Title generator" : "Названия"}</a>
            : <Link to="/behance-title-generator">{en ? "Title generator" : "Названия"}</Link>}
          {current === "description"
            ? <a aria-current="page" href="#tg-editor" onClick={() => setOpen(false)}>{en ? "Description" : "Описание"}</a>
            : <Link to="/behance-description-generator">{en ? "Description" : "Описание"}</Link>}
          {current === "cover"
            ? <a aria-current="page" href="#tg-editor" onClick={()=>setOpen(false)}>{en ? "Cover" : "Обложка"}</a>
            : <Link to="/behance-cover-checker">{en ? "Cover" : "Обложка"}</Link>}
          {current === "tags"
            ? <a aria-current="page" href="#tg-editor" onClick={() => setOpen(false)}>{en ? "Tag generator" : "Подбор тегов"}</a>
            : <Link to="/behance-tag-generator">{en ? "Tag generator" : "Подбор тегов"}</Link>}
          <Link to="/tags">{en ? "Tag catalog" : "Каталог тегов"}</Link>
          <Link to="/guides">{en ? "Guides" : "Гайды"}</Link>
          <Link to="/demo">{en ? "Rank tracking demo" : "Демо мониторинга"}</Link>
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
