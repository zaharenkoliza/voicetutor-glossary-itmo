import React from "react";
import {createRoot} from "react-dom/client";
import {createPortal} from "react-dom";
import {Button} from "@astryxdesign/core/Button";
import {IconButton} from "@astryxdesign/core/IconButton";
import {Tab, TabList} from "@astryxdesign/core/TabList";
import {Theme} from "@astryxdesign/core/theme";
import {neutralTheme} from "@astryxdesign/theme-neutral/built";
import {BookOpen, BookMarked, Braces, Moon, Network, Sun} from "lucide-react";

const sections = [
  ["term", "Словарь", BookOpen, "#term/wer"],
  ["map", "Карта", Network, "#map"],
  ["sources", "Источники", BookMarked, "#sources"],
  ["api", "API", Braces, "#api"]
];
const icons = {book: BookOpen, map: Network};
const base = document.getElementById("asx-nav");
const toolbar = document.getElementById("theme-control");
const mount = document.createElement("div");
document.body.append(mount);
const root = createRoot(mount);
const system = window.matchMedia("(prefers-color-scheme: dark)");
let saved;
try { saved = localStorage.getItem("voicetutor-appearance"); } catch {}
let mode = saved === "light" || saved === "dark" ? saved : (system.matches ? "dark" : "light");

function refresh() {
  const view = document.body.dataset.view || "term";
  const home = base.dataset.home;
  const switchLabel = mode === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
  const ThemeIcon = mode === "dark" ? Sun : Moon;
  document.documentElement.dataset.theme = mode;
  document.querySelectorAll("[data-asx-fallback]").forEach(node => node.remove());
  const actions = [...document.querySelectorAll("[data-asx-action]")];
  const navigation = <TabList value={view} onChange={() => {}} aria-label="Основная навигация" size="lg" layout="fill">
    {sections.map(([key,label,Icon,href]) => <Tab key={key} value={key} label={label} href={home + href} icon={<Icon size={16} aria-hidden="true"/>}/>)}
  </TabList>;
  const toggle = <IconButton label={switchLabel} variant="ghost" size="lg" icon={<ThemeIcon size={19} aria-hidden="true"/>}
    title={switchLabel} onClick={() => {
      mode = mode === "dark" ? "light" : "dark";
      saved = mode;
      try { localStorage.setItem("voicetutor-appearance", mode); } catch {}
      refresh();
    }}/>;
  root.render(<Theme theme={neutralTheme} mode={mode}>
    {createPortal(navigation, base, "nav")}
    {createPortal(toggle, toolbar, "theme")}
    {actions.map(slot => {
      const Glyph = icons[slot.dataset.iconName];
      return createPortal(<Button label={slot.dataset.label} href={slot.dataset.href}
        icon={<Glyph size={16} aria-hidden="true"/>} variant={slot.dataset.asxAction} size="lg"/>, slot, slot.dataset.href);
    })}
  </Theme>);
}
system.addEventListener("change", event => {
  if (saved !== "dark" && saved !== "light") {mode = event.matches ? "dark" : "light"; refresh();}
});
document.addEventListener("vt:render", refresh);
refresh();
