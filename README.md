# WordLite – Web-based Document Editor

A clean, feature-rich Microsoft Word-like document editor that runs entirely in the browser. No backend required — everything is stored locally.

![WordLite Screenshot](https://via.placeholder.com/900x500/1a1a3e/ffffff?text=WordLite+–+Web+Document+Editor)

## ✨ Features

### 📝 Rich Text Editing
- Bold, Italic, Underline, Strikethrough, Superscript, Subscript
- Headings H1–H4, Blockquotes, Code Blocks
- Bullet & Numbered Lists with Indent/Outdent
- Text Alignment: Left, Center, Right, Justify
- Font Family & Font Size selectors
- Text Color & Highlight Color pickers

### 📂 Document Management
- Create, rename (double-click), and delete documents
- Sidebar with search/filter
- Auto-save every 10 seconds
- Manual save with Ctrl+S / Cmd+S
- Persistent storage via localStorage

### 📤 Export & Print
- Export to PDF (via browser print dialog)
- Direct Print support

### 🔐 Authentication
- Sign Up / Sign In system
- Session persistence across page reloads
- Per-user document isolation

### 🎨 UI/UX
- Dark mode toggle
- Zoom in/out (50%–200%)
- Toast notifications
- Collapsible sidebar
- Fully responsive layout

## 🚀 Getting Started

### Run Locally

No build step needed — just open `index.html` in your browser.

```bash
git clone https://github.com/your-username/wordlite.git
cd wordlite
# Option 1: Open directly
open index.html

# Option 2: Use a local server (recommended)
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080` in your browser.

## 📁 Project Structure

```
wordlite/
├── index.html          # Main HTML — app structure & auth screen
├── css/
│   └── style.css       # All styles — themes, layout, components
├── js/
│   └── app.js          # All logic — auth, editor, storage, events
└── README.md
```

## 🛠️ Tech Stack

| Layer      | Technology                            |
|------------|---------------------------------------|
| HTML       | Semantic HTML5                        |
| CSS        | Custom CSS with CSS Variables (no framework) |
| JavaScript | Vanilla JS (ES6+, no frameworks)     |
| Editor     | `contentEditable` + `execCommand`     |
| Storage    | `localStorage` (browser-native)       |
| Fonts      | Google Fonts (Lora, DM Sans, JetBrains Mono) |

## ⌨️ Keyboard Shortcuts

| Shortcut        | Action           |
|-----------------|------------------|
| `Ctrl+S`        | Save document    |
| `Ctrl+B`        | Bold             |
| `Ctrl+I`        | Italic           |
| `Ctrl+U`        | Underline        |
| `Ctrl+Z`        | Undo             |
| `Ctrl+Y`        | Redo             |
| `Tab`           | Indent           |
| `Shift+Tab`     | Outdent          |
| `Escape`        | Close modal      |

## 🔮 Future Improvements

- [ ] Real-time collaboration (Socket.io)
- [ ] Cloud sync (Firebase / Supabase backend)
- [ ] Export to DOCX
- [ ] Image upload (not just URL)
- [ ] Spell check integration
- [ ] Markdown import/export
- [ ] Version history
- [ ] Custom themes / fonts
- [ ] Mobile-optimized toolbar
- [ ] Table editor (resize, add/remove rows/cols)

## 📄 License

MIT License — free to use, modify, and distribute.

---

Made with ❤️ — a fully client-side document editor.
