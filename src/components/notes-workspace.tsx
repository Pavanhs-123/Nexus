"use client";

import { useEffect, useLayoutEffect, useState, useRef, useCallback } from "react";
import { 
  Plus, 
  Search, 
  Trash2, 
  Eye,
  LoaderCircle, 
  Tag, 
  X, 
  FileText, 
  Check,
  FolderOpen,
  Folder,
  Pin,
  Star,
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Grid,
  Code as CodeIcon,
  AlignLeft,
  Quote as QuoteIcon,
  Minus,
  CheckSquare,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  WifiOff,
  CloudLightning,
  ArrowUpDown,
  Activity,
  Menu,
  Sparkles
} from "lucide-react";
import { DrawingCanvas, DrawElement } from "./drawing-canvas";

// Supported block types
export interface EditorBlock {
  id: string;
  type: "text" | "h1" | "h2" | "h3" | "ul" | "ol" | "todo" | "quote" | "code" | "table" | "image" | "drawing" | "divider";
  content: string;
  todoChecked?: boolean;
  imageSrc?: string;
  imageWidth?: number; // e.g. 50 (width percentage)
  imageCaption?: string;
  drawingData?: DrawElement[];
  tableData?: string[][]; // rows x cols
}

interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  folder: string | null;
  isPinned: boolean;
  isFavorite: boolean;
  isTrash: boolean;
  createdAt: string;
  updatedAt: string;
}

// Convert markdown line to block format
function convertMarkdownToBlocks(markdown: string): EditorBlock[] {
  if (!markdown) {
    return [{ id: "first-block", type: "text", content: "" }];
  }
  
  // Check if content is already JSON block list
  try {
    const parsed = JSON.parse(markdown);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
      return parsed;
    }
  } catch {
    // Treat as markdown
  }

  const lines = markdown.split("\n");
  const blocks: EditorBlock[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    if (trimmed.startsWith("# ")) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "h1", content: trimmed.replace("# ", "") });
    } else if (trimmed.startsWith("## ")) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "h2", content: trimmed.replace("## ", "") });
    } else if (trimmed.startsWith("### ")) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "h3", content: trimmed.replace("### ", "") });
    } else if (trimmed.startsWith("- [ ] ") || trimmed.startsWith("- [x] ")) {
      blocks.push({
        id: `block-${i}-${Date.now()}`,
        type: "todo",
        content: trimmed.replace("- [ ] ", "").replace("- [x] ", ""),
        todoChecked: trimmed.startsWith("- [x] ")
      });
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "ul", content: trimmed.substring(2) });
    } else if (/^\d+\.\s/.test(trimmed)) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "ol", content: trimmed.replace(/^\d+\.\s/, "") });
    } else if (trimmed.startsWith("> ")) {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "quote", content: trimmed.substring(2) });
    } else if (trimmed === "---" || trimmed === "***") {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "divider", content: "" });
    } else {
      blocks.push({ id: `block-${i}-${Date.now()}`, type: "text", content: line });
    }
  }
  
  return blocks.length > 0 ? blocks : [{ id: "first-block", type: "text", content: "" }];
}

let globalUniqueCounter = 0;
const generateUniqueId = (prefix = "block") => {
  return `${prefix}-${globalUniqueCounter++}-${Date.now()}`;
};

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface AutoResizingTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
}

function AutoResizingTextarea({ value, style, onChange, onInput, ...props }: AutoResizingTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    adjustHeight();

    const resizeObserver = new ResizeObserver(() => {
      adjustHeight();
    });

    if (textarea.parentElement) {
      resizeObserver.observe(textarea.parentElement);
    }
    resizeObserver.observe(textarea);

    window.addEventListener("resize", adjustHeight);

    if ("fonts" in document) {
      document.fonts.ready.then(adjustHeight);
    }

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", adjustHeight);
    };
  }, [adjustHeight]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => {
        adjustHeight();
        if (onChange) onChange(e);
      }}
      onInput={(e) => {
        adjustHeight();
        if (onInput) onInput(e);
      }}
      style={style}
      {...props}
    />
  );
}

export function NotesWorkspace({ 
  isFocusMode, 
  setIsFocusMode,
  notesListCollapsed,
  setNotesListCollapsed
}: { 
  isFocusMode: boolean; 
  setIsFocusMode: React.Dispatch<React.SetStateAction<boolean>>;
  notesListCollapsed: boolean;
  setNotesListCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  // Block editor states
  const [blocks, setBlocks] = useState<EditorBlock[]>([]);
  const [activeBlockIndex, setActiveBlockIndex] = useState<number | null>(null);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);

  // Media Canvas variables
  const [activeDrawingBlockId, setActiveDrawingBlockId] = useState<string | null>(null);

  // New Note Modal states
  const [newNoteModalOpen, setNewNoteModalOpen] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteFolder, setNewNoteFolder] = useState("");
  const [newNoteTags, setNewNoteTags] = useState("");

  // Sidebar & Layout controls
  const [sidebarWidth, setSidebarWidth] = useState(240);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string | null>(null);
  const [showTrashOnly, setShowTrashOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"updated" | "title">("updated");

  // Document Search states
  const [docSearchOpen, setDocSearchOpen] = useState(false);
  const [docSearchQuery, setDocSearchQuery] = useState("");
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const docSearchInputRef = useRef<HTMLInputElement>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);

  // Editor Widths, Workspace Mode & Lightbox
  const [editorWidth, setEditorWidth] = useState<"reading" | "comfort" | "full">("reading");
  const [workspaceMode, setWorkspaceMode] = useState<"document" | "canvas" | "diagram" | "whiteboard">("document");
  const [lightboxImageSrc, setLightboxImageSrc] = useState<string | null>(null);
  const [slashSearchQuery, setSlashSearchQuery] = useState("");
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);

  // Collapsed Sidebar Sections
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    pinned: false,
    favorites: false,
    folders: false,
    tags: false,
  });

  // UI state
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const saveTitleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const newNoteTitleRef = useRef<HTMLInputElement | null>(null);
  const blocksRef = useRef<EditorBlock[]>(blocks);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);

  // Load preferences on mount (Hydration safe)
  useEffect(() => {
    const listCollapsed = localStorage.getItem("nexus_notes_list_collapsed") === "true";
    const widthPref = localStorage.getItem("nexus_editor_width_preference") as "reading" | "comfort" | "full";
    const timer = setTimeout(() => {
      setNotesListCollapsed(listCollapsed);
      if (widthPref) setEditorWidth(widthPref);
    }, 0);
    return () => clearTimeout(timer);
  }, [setNotesListCollapsed]);

  const toggleNotesList = useCallback(() => {
    setNotesListCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("nexus_notes_list_collapsed", String(next));
      return next;
    });
  }, [setNotesListCollapsed]);

  const handleWidthChange = useCallback((width: "reading" | "comfort" | "full") => {
    setEditorWidth(width);
    localStorage.setItem("nexus_editor_width_preference", width);
  }, []);

  // Reset selected command index on search query change is handled inline when updating query state

  // Sidebar Drag Resizer handler using useEffect listener lifecycle
  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(180, Math.min(450, e.clientX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  // Global keydown shortcuts are now managed at page.tsx shell level

  // Autofocus New Note Title input
  useEffect(() => {
    if (newNoteModalOpen) {
      setTimeout(() => {
        newNoteTitleRef.current?.focus();
      }, 80);
    }
  }, [newNoteModalOpen]);

  // Monitor network status
  useEffect(() => {
    const updateOnlineStatus = () => {
      if (!navigator.onLine) setSaveStatus("offline");
    };
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  // Interface for search matches
  interface SearchMatch {
    blockIndex: number;
    start: number;
    end: number;
  }


  // Scan note blocks to locate search matches
  const getSearchMatches = useCallback((query: string): SearchMatch[] => {
    if (!query) return [];
    const matches: SearchMatch[] = [];
    const lowerQuery = query.toLowerCase();
    
    blocks.forEach((block, blockIndex) => {
      if (block.type === "divider" || block.type === "image" || block.type === "drawing" || block.type === "table") {
        return; // Skip non-text blocks for selection matches
      }
      
      const text = block.content || "";
      const lowerText = text.toLowerCase();
      let idx = lowerText.indexOf(lowerQuery);
      
      while (idx !== -1) {
        matches.push({
          blockIndex,
          start: idx,
          end: idx + query.length
        });
        idx = lowerText.indexOf(lowerQuery, idx + query.length);
      }
    });
    
    return matches;
  }, [blocks]);

  const docSearchMatches = getSearchMatches(docSearchQuery);

  const navigateToMatch = useCallback((index: number) => {
    setCurrentMatchIndex(index);
    setTimeout(() => {
      const activeMatchEl = document.getElementById("active-search-match");
      if (activeMatchEl) {
        activeMatchEl.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }, 50);
  }, []);

  const closeDocSearch = useCallback(() => {
    setDocSearchOpen(false);
    setDocSearchQuery("");
    setCurrentMatchIndex(0);
    setTimeout(() => {
      const textAreas = document.querySelectorAll(".editor-canvas-body textarea");
      if (textAreas && activeBlockIndex !== null && textAreas[activeBlockIndex]) {
        (textAreas[activeBlockIndex] as HTMLTextAreaElement).focus();
      }
    }, 50);
  }, [activeBlockIndex]);

  // Monitor Ctrl+F keyboard trigger in current workspace
  useEffect(() => {
    const handleWorkspaceKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setDocSearchOpen(true);
        setActiveBlockIndex(null); // Clear block focus to show highlights on all blocks
        setTimeout(() => {
          docSearchInputRef.current?.focus();
          docSearchInputRef.current?.select();
        }, 50);
      }
    };
    window.addEventListener("keydown", handleWorkspaceKeyDown);
    return () => window.removeEventListener("keydown", handleWorkspaceKeyDown);
  }, []);

  // Monitor clicks outside the slash commands menu to close it
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (slashMenuOpen && slashMenuRef.current && !slashMenuRef.current.contains(e.target as Node)) {
        setSlashMenuOpen(false);
        setSlashSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, [slashMenuOpen]);

  // Fetch API callback
  const fetchNotes = useCallback(async (selectFirst = false) => {
    try {
      const res = await fetch("/api/notes");
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
        if (selectFirst && data.length > 0) {
          const nonTrash = data.find((n: Note) => !n.isTrash);
          if (nonTrash) {
            setSelectedNoteId(nonTrash.id);
            setBlocks(convertMarkdownToBlocks(nonTrash.content));
          }
        }
      }
    } catch (err: unknown) {
      console.error("Failed to load notes:", err instanceof Error ? err.message : "Unknown error");
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchNotes]);

  // Save changes callback
  const saveNoteData = useCallback(async (id: string, updates: Partial<Note>) => {
    if (!navigator.onLine) {
      setSaveStatus("offline");
      return;
    }
    
    try {
      setSaveStatus("saving");
      const res = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        setSaveStatus("saved");
        const updatedNode = await res.json();
        
        setNotes((prev) => prev.map((n) => {
          if (n.id === id) {
            const merged = { ...updatedNode };
            
            // Keep local title if it has changed since the request was initiated or if it wasn't updated in this request
            if (updates.title === undefined || n.title !== updates.title) {
              merged.title = n.title;
            }
            
            // Keep local content if it has changed since the request was initiated or if it wasn't updated in this request
            if (updates.content === undefined || n.content !== updates.content) {
              merged.content = n.content;
            }
            
            // Keep local tags
            const isArrayEqual = (a: string[], b: string[]) => {
              if (a.length !== b.length) return false;
              return a.every((val, index) => val === b[index]);
            };
            if (updates.tags === undefined || !isArrayEqual(n.tags, updates.tags)) {
              merged.tags = n.tags;
            }
            
            // Keep local folder
            if (updates.folder === undefined || n.folder !== updates.folder) {
              merged.folder = n.folder;
            }
            
            // Keep local boolean states
            if (updates.isPinned === undefined || n.isPinned !== updates.isPinned) {
              merged.isPinned = n.isPinned;
            }
            if (updates.isFavorite === undefined || n.isFavorite !== updates.isFavorite) {
              merged.isFavorite = n.isFavorite;
            }
            if (updates.isTrash === undefined || n.isTrash !== updates.isTrash) {
              merged.isTrash = n.isTrash;
            }
            
            return merged;
          }
          return n;
        }));
      } else {
        setSaveStatus("error");
      }
    } catch (err) {
      console.error("Save note error:", err);
      setSaveStatus("error");
    }
  }, []);

  // Debounced auto-save triggers
  const triggerAutosave = useCallback((updatedBlocks: EditorBlock[]) => {
    if (!selectedNoteId) return;
    setSaveStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    
    saveTimerRef.current = setTimeout(() => {
      saveNoteData(selectedNoteId, {
        content: JSON.stringify(updatedBlocks),
      });
    }, 1200);
  }, [selectedNoteId, saveNoteData]);

  // Debounced title auto-save
  const triggerTitleAutosave = useCallback((updatedTitle: string) => {
    if (!selectedNoteId) return;
    setSaveStatus("saving");
    if (saveTitleTimerRef.current) clearTimeout(saveTitleTimerRef.current);
    
    saveTitleTimerRef.current = setTimeout(() => {
      saveNoteData(selectedNoteId, {
        title: updatedTitle,
      });
    }, 1200);
  }, [selectedNoteId, saveNoteData]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (saveTitleTimerRef.current) clearTimeout(saveTitleTimerRef.current);
    };
  }, []);

  // Select note from list
  const selectNote = (note: Note) => {
    const pendingUpdates: Partial<Note> = {};
    
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      pendingUpdates.content = JSON.stringify(blocks);
    }
    if (saveTitleTimerRef.current) {
      clearTimeout(saveTitleTimerRef.current);
      const currentSelectedNote = notes.find((n) => n.id === selectedNoteId);
      if (currentSelectedNote) {
        pendingUpdates.title = currentSelectedNote.title;
      }
    }
    
    if (Object.keys(pendingUpdates).length > 0 && selectedNoteId) {
      saveNoteData(selectedNoteId, pendingUpdates);
    }
    
    setSelectedNoteId(note.id);
    setBlocks(convertMarkdownToBlocks(note.content));
    setSaveStatus("idle");
  };

  // Toggle favorite / pinned status
  const handleToggleState = (id: string, field: "isPinned" | "isFavorite" | "isTrash") => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const nextVal = !target[field];
    
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, [field]: nextVal } : n))
    );
    saveNoteData(id, { [field]: nextVal });
    
    if (field === "isTrash" && nextVal && selectedNoteId === id) {
      setSelectedNoteId(null);
      setBlocks([]);
    }
  };

  // Create Note Modal trigger
  const handleCreateNote = async () => {
    const folderVal = newNoteFolder.trim() || null;
    const tagArray = newNoteTags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newNoteTitle.trim() || "Untitled Note",
          folder: folderVal,
          tags: tagArray,
        }),
      });

      if (res.ok) {
        const newNote = await res.json();
        setNotes((prev) => [newNote, ...prev]);
        setSelectedNoteId(newNote.id);
        setBlocks([{ id: generateUniqueId("first"), type: "text", content: "" }]);
        setNewNoteModalOpen(false);
        setNewNoteTitle("");
        setNewNoteFolder("");
        setNewNoteTags("");
        
        // Immediately focus first block
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas.length > 0) {
            (textAreas[0] as HTMLTextAreaElement).focus();
          }
        }, 100);
      }
    } catch (err) {
      console.error("Create note failed:", err);
    }
  };

  // Permanently delete note from database
  const handleHardDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this note?")) return;
    
    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (selectedNoteId === id) {
          setSelectedNoteId(null);
          setBlocks([]);
        }
      }
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  // Callback to save drawings from the vector canvas modal safely
  const handleSaveDrawing = useCallback((elements: DrawElement[]) => {
    if (activeDrawingBlockId === null) return;
    const nextBlocks = blocksRef.current.map((b) => {
      if (b.id === activeDrawingBlockId) {
        return { ...b, drawingData: elements };
      }
      return b;
    });
    setBlocks(nextBlocks);
    setActiveDrawingBlockId(null);
    triggerAutosave(nextBlocks);
  }, [activeDrawingBlockId, triggerAutosave]);

  const handleModalKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCreateNote();
    } else if (e.key === "Escape") {
      setNewNoteModalOpen(false);
    }
  };

  const handleNonTextBlockKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const nextBlocks = [...blocks];
      const newBlock: EditorBlock = {
        id: generateUniqueId(),
        type: "text",
        content: "",
        todoChecked: false
      };
      nextBlocks.splice(index + 1, 0, newBlock);
      setBlocks(nextBlocks);
      triggerAutosave(nextBlocks);
      setActiveBlockIndex(index + 1);
      
      setTimeout(() => {
        const textAreas = editorRef.current?.querySelectorAll("textarea");
        if (textAreas && textAreas[index + 1]) {
          (textAreas[index + 1] as HTMLTextAreaElement).focus();
        }
      }, 50);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      const nextBlocks = blocks.filter((_, i) => i !== index);
      setBlocks(nextBlocks);
      triggerAutosave(nextBlocks);
      const targetIndex = index > 0 ? index - 1 : 0;
      setActiveBlockIndex(targetIndex);
      setTimeout(() => {
        const textAreas = editorRef.current?.querySelectorAll("textarea");
        if (textAreas && textAreas[targetIndex]) {
          (textAreas[targetIndex] as HTMLTextAreaElement).focus();
        }
      }, 50);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (index > 0) {
        setActiveBlockIndex(index - 1);
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas[index - 1]) {
            (textAreas[index - 1] as HTMLTextAreaElement).focus();
          } else {
            const blockElements = editorRef.current?.querySelectorAll(".block-wrapper");
            if (blockElements && blockElements[index - 1]) {
              (blockElements[index - 1] as HTMLDivElement).focus();
            }
          }
        }, 50);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (index < blocks.length - 1) {
        setActiveBlockIndex(index + 1);
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas[index + 1]) {
            (textAreas[index + 1] as HTMLTextAreaElement).focus();
          } else {
            const blockElements = editorRef.current?.querySelectorAll(".block-wrapper");
            if (blockElements && blockElements[index + 1]) {
              (blockElements[index + 1] as HTMLDivElement).focus();
            }
          }
        }, 50);
      }
    }
  };

  // Block text mutations
  const updateBlockContent = (index: number, content: string) => {
    const nextBlocks = [...blocks];
    nextBlocks[index] = { ...nextBlocks[index], content };

    setBlocks(nextBlocks);
    triggerAutosave(nextBlocks);
  };

  // Convert markdown prefixes on space
  const handleMarkdownShortcuts = (index: number, value: string) => {
    const nextBlocks = [...blocks];
    const block = nextBlocks[index];

    if (block.type === "text") {
      if (value === "# ") {
        block.type = "h1";
        block.content = "";
      } else if (value === "## ") {
        block.type = "h2";
        block.content = "";
      } else if (value === "### ") {
        block.type = "h3";
        block.content = "";
      } else if (value === "[] ") {
        block.type = "todo";
        block.content = "";
        block.todoChecked = false;
      } else if (value === "- ") {
        block.type = "ul";
        block.content = "";
      } else if (value === "1. ") {
        block.type = "ol";
        block.content = "";
      } else if (value === "> ") {
        block.type = "quote";
        block.content = "";
      } else if (value === "--- ") {
        block.type = "divider";
        block.content = "";
      }
      if (block.type !== "text") {
        setBlocks(nextBlocks);
        triggerAutosave(nextBlocks);
        return true;
      }
    }
    return false;
  };

  // Manage key down shortcuts
  const handleBlockKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    const target = e.target as HTMLTextAreaElement;
    const start = target.selectionStart;
    const end = target.selectionEnd;

    // Enter: Insert block
    if (e.key === "Enter" && !e.shiftKey && !slashMenuOpen) {
      const currentBlock = blocks[index];
      if (currentBlock.type === "code") {
        return; // Allow standard newline entry in code textareas
      }
      e.preventDefault();
      const remainingContent = currentBlock.content.substring(start);
      const nextBlocks = blocks.map((b, idx) => {
        if (idx === index) {
          return { ...b, content: b.content.substring(0, start) };
        }
        return b;
      });

      const newBlock: EditorBlock = {
        id: generateUniqueId(),
        type: currentBlock.type === "ul" || currentBlock.type === "ol" || currentBlock.type === "todo" ? currentBlock.type : "text",
        content: remainingContent,
        todoChecked: false
      };

      nextBlocks.splice(index + 1, 0, newBlock);
      setBlocks(nextBlocks);
      triggerAutosave(nextBlocks);

      setTimeout(() => {
        const textAreas = editorRef.current?.querySelectorAll("textarea");
        if (textAreas && textAreas[index + 1]) {
          (textAreas[index + 1] as HTMLTextAreaElement).focus();
        }
      }, 50);
      return;
    }

    // Backspace: Merge block
    if (e.key === "Backspace" && start === 0 && end === 0) {
      if (index === 0) return;
      e.preventDefault();
      const nextBlocks = [...blocks];
      const currentBlock = nextBlocks[index];
      const previousBlock = nextBlocks[index - 1];

      if (currentBlock.type !== "text" && currentBlock.content === "") {
        // Change back to normal paragraph text first
        currentBlock.type = "text";
        setBlocks(nextBlocks);
        return;
      }

      // Merge text contents
      const prevLength = previousBlock.content.length;
      previousBlock.content += currentBlock.content;
      nextBlocks.splice(index, 1);
      setBlocks(nextBlocks);
      triggerAutosave(nextBlocks);

      setTimeout(() => {
        const textAreas = editorRef.current?.querySelectorAll("textarea");
        if (textAreas && textAreas[index - 1]) {
          const prevArea = textAreas[index - 1] as HTMLTextAreaElement;
          prevArea.focus();
          prevArea.setSelectionRange(prevLength, prevLength);
        }
      }, 50);
      return;
    }

    // Arrow keys navigation
    if (e.key === "ArrowUp" && start === 0) {
      e.preventDefault();
      const textAreas = editorRef.current?.querySelectorAll("textarea");
      if (textAreas && textAreas[index - 1]) {
        (textAreas[index - 1] as HTMLTextAreaElement).focus();
      }
      return;
    }

    if (e.key === "ArrowDown" && start === target.value.length) {
      e.preventDefault();
      const textAreas = editorRef.current?.querySelectorAll("textarea");
      if (textAreas && textAreas[index + 1]) {
        (textAreas[index + 1] as HTMLTextAreaElement).focus();
      }
      return;
    }

    // Slash command trigger
    if (e.key === "/") {
      e.preventDefault();
      e.stopPropagation();
      setSlashMenuOpen(true);
      setSlashSearchQuery("");
      setSelectedCommandIndex(0);
    }
  };

  // Convert Block type
  const handleSelectBlockType = useCallback((type: EditorBlock["type"]) => {
    if (activeBlockIndex === null) return;
    
    setBlocks((prevBlocks) => {
      const nextBlocks = [...prevBlocks];
      if (type === "table") {
        nextBlocks[activeBlockIndex] = {
          ...nextBlocks[activeBlockIndex],
          type,
          content: "",
          tableData: [
            ["Header 1", "Header 2"],
            ["Row 1 Col 1", "Row 1 Col 2"],
          ]
        };
      } else if (type === "image") {
        nextBlocks[activeBlockIndex] = {
          ...nextBlocks[activeBlockIndex],
          type,
          content: "",
          imageSrc: "",
          imageWidth: 100,
          imageCaption: "Image Caption"
        };
      } else if (type === "drawing") {
        nextBlocks[activeBlockIndex] = {
          ...nextBlocks[activeBlockIndex],
          type,
          content: "",
          drawingData: []
        };
      } else {
        // Strip trailing slash
        let cleanContent = nextBlocks[activeBlockIndex].content;
        if (cleanContent.endsWith("/")) {
          cleanContent = cleanContent.slice(0, -1);
        }
        nextBlocks[activeBlockIndex] = {
          ...nextBlocks[activeBlockIndex],
          type,
          content: cleanContent
        };
      }
      
      setTimeout(() => {
        triggerAutosave(nextBlocks);
      }, 0);
      
      return nextBlocks;
    });

    setSlashMenuOpen(false);
    setSlashSearchQuery("");
    setSelectedCommandIndex(0);

    // Return focus to active textarea
    setTimeout(() => {
      const textAreas = document.querySelectorAll(".editor-canvas-body textarea");
      if (textAreas && activeBlockIndex !== null && textAreas[activeBlockIndex]) {
        (textAreas[activeBlockIndex] as HTMLTextAreaElement).focus();
      }
    }, 50);
  }, [activeBlockIndex, triggerAutosave]);

  // Handle Drag & Drop Files
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find((f) => f.type.startsWith("image/"));
    if (imageFile) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          const newBlock: EditorBlock = {
            id: `img-${Date.now()}`,
            type: "image",
            content: "",
            imageSrc: reader.result as string,
            imageWidth: 100,
            imageCaption: imageFile.name,
          };
          const nextBlocks = [...blocks];
          const insertIdx = activeBlockIndex !== null ? activeBlockIndex + 1 : blocks.length;
          nextBlocks.splice(insertIdx, 0, newBlock);
          setBlocks(nextBlocks);
          triggerAutosave(nextBlocks);
        }
      };
      reader.readAsDataURL(imageFile);
    }
  };

  // Handle Clipboard Copy-Paste Images
  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (file) {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result) {
            const newBlock: EditorBlock = {
              id: `img-${Date.now()}`,
              type: "image",
              content: "",
              imageSrc: reader.result as string,
              imageWidth: 75,
              imageCaption: "Pasted Image",
            };
            const nextBlocks = [...blocks];
            const insertIdx = activeBlockIndex !== null ? activeBlockIndex + 1 : blocks.length;
            nextBlocks.splice(insertIdx, 0, newBlock);
            setBlocks(nextBlocks);
            triggerAutosave(nextBlocks);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  // Change Image width resizing percentage
  const handleImageResize = (blockId: string, percentage: number) => {
    const nextBlocks = blocks.map((b) => {
      if (b.id === blockId) return { ...b, imageWidth: percentage };
      return b;
    });
    setBlocks(nextBlocks);
    triggerAutosave(nextBlocks);
  };

  // Image Upload Trigger
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, blockId: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          const nextBlocks = blocks.map((b) => {
            if (b.id === blockId) {
              return { ...b, imageSrc: reader.result as string, imageCaption: file.name };
            }
            return b;
          });
          setBlocks(nextBlocks);
          triggerAutosave(nextBlocks);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Table Cell Editing
  const handleTableCellEdit = (blockId: string, rIdx: number, cIdx: number, val: string) => {
    const nextBlocks = blocks.map((b) => {
      if (b.id === blockId && b.tableData) {
        const nextData = b.tableData.map((row, ri) => 
          row.map((cell, ci) => (ri === rIdx && ci === cIdx ? val : cell))
        );
        return { ...b, tableData: nextData };
      }
      return b;
    });
    setBlocks(nextBlocks);
    triggerAutosave(nextBlocks);
  };

  // Table mutations
  const handleAddTableRow = (blockId: string) => {
    const nextBlocks = blocks.map((b) => {
      if (b.id === blockId && b.tableData) {
        const nextData = [...b.tableData, new Array(b.tableData[0].length).fill("")];
        return { ...b, tableData: nextData };
      }
      return b;
    });
    setBlocks(nextBlocks);
    triggerAutosave(nextBlocks);
  };

  const handleAddTableCol = (blockId: string) => {
    const nextBlocks = blocks.map((b) => {
      if (b.id === blockId && b.tableData) {
        const nextData = b.tableData.map((row) => [...row, ""]);
        return { ...b, tableData: nextData };
      }
      return b;
    });
    setBlocks(nextBlocks);
    triggerAutosave(nextBlocks);
  };

  const handleTextareaInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    target.style.height = "auto";
    target.style.height = `${target.scrollHeight}px`;
  };

  // Split block content into matching segments and wrap with highlights
  const getHighlightedParts = (text: string, query: string, blockIndex: number) => {
    if (!query) return text;
    
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    
    // Compute the global match index prefix for matches in this block
    let globalMatchStartIndex = 0;
    for (let i = 0; i < blockIndex; i++) {
      const b = blocks[i];
      if (b.type !== "divider" && b.type !== "image" && b.type !== "drawing" && b.type !== "table" && b.content) {
        const lowerB = b.content.toLowerCase();
        let countIdx = lowerB.indexOf(lowerQuery);
        while (countIdx !== -1) {
          globalMatchStartIndex++;
          countIdx = lowerB.indexOf(lowerQuery, countIdx + lowerQuery.length);
        }
      }
    }
    
    let matchIdx = lowerText.indexOf(lowerQuery);
    let localMatchCounter = 0;
    
    if (matchIdx === -1) return text;
    
    while (matchIdx !== -1) {
      // Push segment before match
      parts.push(text.substring(lastIndex, matchIdx));
      
      const currentGlobalIdx = globalMatchStartIndex + localMatchCounter;
      const isCurrentActive = docSearchOpen && currentGlobalIdx === currentMatchIndex;
      const matchText = text.substring(matchIdx, matchIdx + query.length);
      
      parts.push(
        <mark 
          key={matchIdx} 
          id={isCurrentActive ? "active-search-match" : undefined}
          style={{
            background: isCurrentActive ? "#ff9500" : "rgba(255, 222, 100, 0.4)",
            color: isCurrentActive ? "white" : "var(--ink)",
            borderRadius: "2px",
            padding: "1px 2px",
            boxShadow: isCurrentActive ? "0 0 0 2px rgba(255, 149, 0, 0.3)" : "none",
            fontWeight: isCurrentActive ? "600" : "normal"
          }}
        >
          {matchText}
        </mark>
      );
      
      lastIndex = matchIdx + query.length;
      localMatchCounter++;
      matchIdx = lowerText.indexOf(lowerQuery, lastIndex);
    }
    
    parts.push(text.substring(lastIndex));
    return parts;
  };

  // Rendering individual blocks in the canvas editor
  const renderBlockItem = (block: EditorBlock, index: number) => {
    const isActive = activeBlockIndex === index;

    // Render separator divider
    if (block.type === "divider") {
      return (
        <div 
          key={block.id} 
          className="block-wrapper divider-wrapper" 
          onClick={(e) => { setActiveBlockIndex(index); e.currentTarget.focus(); }}
          onKeyDown={(e) => handleNonTextBlockKeyDown(e, index)}
          tabIndex={0}
          style={{ outline: "none" }}
        >
          <hr style={{ border: 0, borderTop: "1px solid var(--border)", margin: "16px 0" }} />
          {isActive && (
            <button className="delete-block-btn" onClick={() => {
              const next = blocks.filter((_, i) => i !== index);
              setBlocks(next);
              triggerAutosave(next);
            }}>
              <Trash2 size={12} />
            </button>
          )}
        </div>
      );
    }

    // Render Table blocks
    if (block.type === "table" && block.tableData) {
      return (
        <div 
          key={block.id} 
          className={`block-wrapper table-wrapper ${isActive ? "active-table" : ""}`} 
          onClick={(e) => { setActiveBlockIndex(index); e.currentTarget.focus(); }} 
          onKeyDown={(e) => handleNonTextBlockKeyDown(e, index)}
          tabIndex={0}
          style={{ position: "relative", outline: "none", marginBottom: "32px" }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", margin: "12px 0", fontSize: "13px" }}>
            <tbody>
              {block.tableData.map((row, ri) => (
                <tr key={ri} style={{ borderBottom: "1px solid var(--border)" }}>
                  {row.map((cell, ci) => (
                    <td key={ci} style={{ borderRight: "1px solid var(--border)", padding: "8px" }}>
                      <input
                        value={cell}
                        onChange={(e) => handleTableCellEdit(block.id, ri, ci, e.target.value)}
                        placeholder="..."
                        style={{ border: 0, outline: "none", background: "transparent", width: "100%", color: "var(--ink)" }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div 
            className="table-controls"
            style={{ 
              position: "absolute", 
              bottom: "-24px", 
              right: "4px", 
              display: "flex", 
              gap: "6px", 
              background: "var(--surface)", 
              border: "1px solid var(--border)", 
              borderRadius: "8px", 
              padding: "4px 8px", 
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              zIndex: 10
            }}
          >
            <button className="new-note" style={{ padding: "4px 8px", fontSize: "11px", height: "24px" }} onClick={() => handleAddTableRow(block.id)}>+ Row</button>
            <button className="new-note" style={{ padding: "4px 8px", fontSize: "11px", height: "24px" }} onClick={() => handleAddTableCol(block.id)}>+ Column</button>
            <button className="delete-note-btn" style={{ padding: "4px", height: "24px", width: "24px", display: "grid", placeItems: "center" }} onClick={() => {
              const next = blocks.filter((_, i) => i !== index);
              setBlocks(next);
              triggerAutosave(next);
            }}><Trash2 size={12} /></button>
          </div>
        </div>
      );
    }

    // Render Drawing Block
    if (block.type === "drawing" && block.drawingData) {
      const hasDrawing = block.drawingData.length > 0;
      return (
        <div 
          key={block.id} 
          className="block-wrapper drawing-block-wrapper" 
          onClick={(e) => { setActiveBlockIndex(index); e.currentTarget.focus(); }} 
          onKeyDown={(e) => handleNonTextBlockKeyDown(e, index)}
          tabIndex={0}
          style={{ 
            position: "relative", 
            outline: "none",
            border: "1px solid var(--border)", 
            borderRadius: "12px", 
            padding: "16px", 
            background: "var(--surface)", 
            display: "flex", 
            flexDirection: "column", 
            gap: "12px", 
            margin: "24px 0",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.02)"
          }}
        >
          {hasDrawing ? (
            <div 
              onClick={() => setActiveDrawingBlockId(block.id)}
              style={{ width: "100%", height: "240px", cursor: "pointer", background: "var(--surface)", border: "1px dashed var(--border)", borderRadius: "8px", overflow: "hidden" }}
            >
              <svg width="100%" height="100%">
                <g transform="scale(0.8) translate(20, 20)">
                  {block.drawingData.map((el) => {
                    if (el.type === "freehand" && el.points) {
                      return (
                        <path
                          key={el.id}
                          d={el.points.reduce((path, p, idx) => path + `${idx === 0 ? "M" : "L"} ${el.x + p.x} ${el.y + p.y}`, "")}
                          fill="none"
                          stroke={el.color}
                          strokeWidth="2"
                        />
                      );
                    }
                    if (el.type === "rect") {
                      return <rect key={el.id} x={el.x} y={el.y} width={el.width} height={el.height} fill={el.fill} stroke={el.color} strokeWidth="2" rx="4" />;
                    }
                    if (el.type === "circle") {
                      return <ellipse key={el.id} cx={el.x + el.width / 2} cy={el.y + el.height / 2} rx={el.width / 2} ry={el.height / 2} fill={el.fill} stroke={el.color} strokeWidth="2" />;
                    }
                    if (el.type === "diamond") {
                      return <polygon key={el.id} points={`${el.x + el.width / 2},${el.y} ${el.x + el.width},${el.y + el.height / 2} ${el.x + el.width / 2},${el.y + el.height} ${el.x},${el.y + el.height / 2}`} fill={el.fill} stroke={el.color} strokeWidth="2" />;
                    }
                    if (el.type === "arrow") {
                      return <line key={el.id} x1={el.x} y1={el.y} x2={el.x + el.width} y2={el.y + el.height} stroke={el.color} strokeWidth="2" />;
                    }
                    if (el.type === "text" || el.type === "sticky") {
                      return (
                        <g key={el.id}>
                          <rect x={el.x} y={el.y} width={el.width} height={el.height} fill={el.type === "sticky" ? el.fill : "transparent"} stroke={el.type === "sticky" ? el.color : "transparent"} rx="4" />
                          <text x={el.x + 8} y={el.y + 18} fill="var(--ink)" fontSize="11">{el.text || "Sticky"}</text>
                        </g>
                      );
                    }
                    return null;
                  })}
                </g>
              </svg>
            </div>
          ) : (
            <div 
              onClick={() => setActiveDrawingBlockId(block.id)}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "150px", border: "1px dashed var(--border)", borderRadius: "8px", background: "var(--surface)", cursor: "pointer", color: "var(--muted)", gap: "8px" }}
            >
              <Activity size={24} style={{ color: "var(--accent)" }} />
              <span style={{ fontSize: "12px", fontWeight: "bold" }}>Click to open Vector Canvas & draw</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <button className="new-note" style={{ padding: "6px 12px", fontSize: "11px" }} onClick={() => setActiveDrawingBlockId(block.id)}>Edit Drawing Board</button>
            <button className="delete-note-btn" style={{ padding: "6px" }} onClick={() => {
              const next = blocks.filter((_, i) => i !== index);
              setBlocks(next);
              triggerAutosave(next);
            }}><Trash2 size={12} /></button>
          </div>
        </div>
      );
    }

    // Render Image Blocks
    if (block.type === "image") {
      const hasSrc = block.imageSrc && block.imageSrc.length > 0;
      return (
        <div 
          key={block.id} 
          className="block-wrapper image-block-wrapper" 
          onClick={(e) => { setActiveBlockIndex(index); e.currentTarget.focus(); }} 
          onKeyDown={(e) => handleNonTextBlockKeyDown(e, index)}
          tabIndex={0}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", margin: "24px 0", gap: "8px", outline: "none" }}
        >
          {hasSrc ? (
            <div style={{ width: `${block.imageWidth || 100}%`, transition: "width 0.15s ease", position: "relative" }} className="resizable-image-container">
              {/* Resizing options */}
              <div className="image-resize-toolbar" style={{ position: "absolute", top: "8px", right: "8px", display: "flex", gap: "4px", background: "rgba(0,0,0,0.6)", padding: "4px", borderRadius: "8px", zIndex: 10 }}>
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => handleImageResize(block.id, pct)}
                    style={{ fontSize: "10px", color: "white", background: "transparent", border: 0, padding: "2px 6px", cursor: "pointer", fontWeight: "bold" }}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={block.imageSrc}
                alt="Uploaded"
                onClick={() => setLightboxImageSrc(block.imageSrc || null)}
                style={{ width: "100%", borderRadius: "8px", border: "1px solid var(--border)", display: "block", height: "auto", cursor: "zoom-in" }}
              />
              <input
                value={block.imageCaption || ""}
                onChange={(e) => {
                  const next = blocks.map((b) => b.id === block.id ? { ...b, imageCaption: e.target.value } : b);
                  setBlocks(next);
                  triggerAutosave(next);
                }}
                placeholder="Write an image caption..."
                style={{ width: "100%", border: 0, background: "transparent", textAlign: "center", fontSize: "11px", color: "var(--muted)", outline: "none", marginTop: "6px" }}
              />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "160px", width: "100%", border: "1px dashed var(--border)", borderRadius: "8px", background: "var(--bg)", gap: "10px" }}>
              <ImageIcon size={28} style={{ color: "var(--accent)" }} />
              <label style={{ fontSize: "12px", background: "var(--accent)", color: "white", padding: "6px 12px", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}>
                Select Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, block.id)}
                  style={{ display: "none" }}
                />
              </label>
              <span style={{ fontSize: "10px", color: "var(--muted)" }}>Drag & Drop or paste image from clipboard anywhere</span>
            </div>
          )}
          {isActive && (
            <button className="delete-block-btn" onClick={() => {
              const next = blocks.filter((_, i) => i !== index);
              setBlocks(next);
              triggerAutosave(next);
            }}>
              <Trash2 size={12} />
            </button>
          )}
        </div>
      );
    }

    // Normal text headers, list formatting
    let placeholder = "Press '/' for commands...";
    if (block.type === "h1") placeholder = "Heading 1";
    if (block.type === "h2") placeholder = "Heading 2";
    if (block.type === "h3") placeholder = "Heading 3";
    if (block.type === "quote") placeholder = "Quote";
    if (block.type === "code") placeholder = "Source code...";

    const textStyle: React.CSSProperties = {
      width: "100%",
      border: 0,
      outline: "none",
      background: "transparent",
      resize: "none",
      overflow: "hidden",
      lineHeight: "1.75",
      color: "var(--ink)",
      margin: 0,
      padding: "2px 0",
      fontSize: block.type === "h1" ? "30px" : block.type === "h2" ? "24px" : block.type === "h3" ? "20px" : block.type === "code" ? "13.5px" : "17.5px",
      fontWeight: block.type === "h1" || block.type === "h2" || block.type === "h3" ? 750 : "normal",
      fontFamily: block.type === "code" ? "monospace" : "inherit"
    };

    return (
      <div 
        key={block.id} 
        className={`block-wrapper ${block.type}-wrapper ${isActive ? "active-block" : ""}`}
        onClick={() => setActiveBlockIndex(index)}
        style={{ position: "relative", display: "flex", gap: "8px", alignItems: "flex-start", width: "100%" }}
      >
        {/* Prepend bullets/checkmarks */}
        {block.type === "ul" && (
          <span style={{ fontSize: "14px", color: "var(--accent)", alignSelf: "center", paddingLeft: "4px" }}>•</span>
        )}
        {block.type === "ol" && (
          <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "bold", alignSelf: "center", minWidth: "16px" }}>{index + 1}.</span>
        )}
        {block.type === "todo" && (
          <input
            type="checkbox"
            checked={block.todoChecked || false}
            onChange={(e) => {
              const next = [...blocks];
              next[index].todoChecked = e.target.checked;
              setBlocks(next);
              triggerAutosave(next);
            }}
            style={{ width: "16px", height: "16px", alignSelf: "center", accentColor: "var(--accent)" }}
          />
        )}

        {docSearchOpen && docSearchQuery && activeBlockIndex !== index ? (
          <div
            onClick={() => {
              setActiveBlockIndex(index);
              setTimeout(() => {
                const textAreas = document.querySelectorAll(".editor-canvas-body textarea");
                if (textAreas && textAreas[index]) {
                  const ta = textAreas[index] as HTMLTextAreaElement;
                  ta.focus();
                  ta.style.height = "auto";
                  ta.style.height = `${ta.scrollHeight}px`;
                }
              }, 50);
            }}
            style={{
              ...textStyle,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              cursor: "text",
              minHeight: "24px"
            }}
          >
            {getHighlightedParts(block.content, docSearchQuery, index)}
          </div>
        ) : (
          <AutoResizingTextarea
            value={block.content}
            onChange={(e) => {
              handleTextareaInput(e);
              updateBlockContent(index, e.target.value);
              // check for markdown shortcuts
              handleMarkdownShortcuts(index, e.target.value);
            }}
            onKeyDown={(e) => handleBlockKeyDown(e, index)}
            onInput={handleTextareaInput}
            placeholder={placeholder}
            rows={1}
            style={textStyle}
          />
        )}

        {/* Delete Block Overlay */}
        {isActive && blocks.length > 1 && (
          <button className="delete-block-btn" onClick={() => {
            const next = blocks.filter((_, i) => i !== index);
            setBlocks(next);
            triggerAutosave(next);
          }}>
            <Trash2 size={12} />
          </button>
        )}
      </div>
    );
  };

  const getEditorMaxWidth = () => {
    if (editorWidth === "comfort") return "1000px";
    if (editorWidth === "full") return "100%";
    return "720px";
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const isBackground = e.target === e.currentTarget || 
      (e.target as HTMLElement).classList.contains("editor-canvas-body") ||
      (e.target as HTMLElement).classList.contains("editor-content-scroll") ||
      (e.target as HTMLElement).classList.contains("limit-width-container");
      
    if (isBackground) {
      if (blocks.length === 0) {
        const newBlock: EditorBlock = {
          id: generateUniqueId(),
          type: "text",
          content: "",
          todoChecked: false
        };
        setBlocks([newBlock]);
        setActiveBlockIndex(0);
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas[0]) {
            (textAreas[0] as HTMLTextAreaElement).focus();
          }
        }, 50);
        return;
      }

      const lastIndex = blocks.length - 1;
      const lastBlock = blocks[lastIndex];
      
      const isTextBlock = lastBlock.type === "text" || 
        lastBlock.type === "h1" || 
        lastBlock.type === "h2" || 
        lastBlock.type === "h3" || 
        lastBlock.type === "quote" || 
        lastBlock.type === "ul" || 
        lastBlock.type === "ol" || 
        lastBlock.type === "todo";

      if (isTextBlock) {
        setActiveBlockIndex(lastIndex);
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas.length > 0) {
            (textAreas[textAreas.length - 1] as HTMLTextAreaElement).focus();
          }
        }, 50);
      } else {
        const newBlock: EditorBlock = {
          id: generateUniqueId(),
          type: "text",
          content: "",
          todoChecked: false
        };
        const nextBlocks = [...blocks, newBlock];
        setBlocks(nextBlocks);
        triggerAutosave(nextBlocks);
        setActiveBlockIndex(lastIndex + 1);
        setTimeout(() => {
          const textAreas = editorRef.current?.querySelectorAll("textarea");
          if (textAreas && textAreas.length > 0) {
            (textAreas[textAreas.length - 1] as HTMLTextAreaElement).focus();
          }
        }, 50);
      }
    }
  };



  const renderWorkspaceContent = () => {
    if (workspaceMode === "canvas") {
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--muted)", gap: "12px", background: "var(--bg)", width: "100%" }}>
          <Activity size={32} style={{ color: "var(--accent)" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>Infinite Canvas Mode</h3>
          <p style={{ fontSize: "12px", margin: 0 }}>This visualization canvas will plug into the workspace layout in Future Milestones.</p>
        </div>
      );
    }
    if (workspaceMode === "diagram") {
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--muted)", gap: "12px", background: "var(--bg)", width: "100%" }}>
          <Grid size={32} style={{ color: "var(--accent)" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>Diagram Editor Mode</h3>
          <p style={{ fontSize: "12px", margin: 0 }}>The diagram flow editor will plug into the workspace layout in Future Milestones.</p>
        </div>
      );
    }
    if (workspaceMode === "whiteboard") {
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--muted)", gap: "12px", background: "var(--bg)", width: "100%" }}>
          <Sparkles size={32} style={{ color: "var(--accent)" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>Whiteboard Workspace Mode</h3>
          <p style={{ fontSize: "12px", margin: 0 }}>The collaborative sketch whiteboard will plug into the workspace layout in Future Milestones.</p>
        </div>
      );
    }

    if (!selectedNoteId || !selectedNote) return null;

    // Default document workspace mode
    return (
      <div 
        ref={editorRef}
        className="editor-content-scroll editor-canvas-body"
        onClick={handleCanvasClick}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onPaste={handlePaste}
        style={{
          flex: 1,
          width: "100%",
          overflowY: "auto",
          padding: "60px 0 120px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center"
        }}
      >
        <div 
          className="limit-width-container"
          style={{ 
            width: "100%", 
            maxWidth: getEditorMaxWidth(), 
            padding: "0 24px", 
            display: "flex", 
            flexDirection: "column", 
            gap: "24px", 
            transition: "max-width 0.2s ease" 
          }}
        >
          {/* Large Hero Title Input */}
          <input
            value={selectedNote.title}
            onChange={(e) => {
              const newTitle = e.target.value;
              setNotes((prev) => prev.map((n) => n.id === selectedNoteId ? { ...n, title: newTitle } : n));
              triggerTitleAutosave(newTitle);
            }}
            placeholder="Untitled Page"
            style={{
              fontSize: "36px",
              fontWeight: 800,
              color: "var(--ink)",
              background: "transparent",
              border: 0,
              outline: "none",
              width: "100%",
              marginBottom: "28px",
              letterSpacing: "-0.9px"
            }}
          />

          {blocks.map((block, index) => renderBlockItem(block, index))}
        </div>
      </div>
    );
  };

  // Sort notes logic
  const sortedNotes = [...notes]
    .filter((n) => {
      const matchesSearch =
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesTag = selectedTag ? n.tags.includes(selectedTag) : true;
      const matchesFolder = selectedFolderFilter ? n.folder === selectedFolderFilter : true;
      const matchesTrash = showTrashOnly ? n.isTrash : !n.isTrash;

      return matchesSearch && matchesTag && matchesFolder && matchesTrash;
    })
    .sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  // Folder grouping tree logic
  const uniqueFolders = Array.from(new Set(notes.map((n) => n.folder).filter(Boolean))) as string[];

  // Favorites & Pinned lists
  const favoriteNotes = notes.filter((n) => n.isFavorite && !n.isTrash);
  const pinnedNotes = notes.filter((n) => n.isPinned && !n.isTrash);
  const allUniqueTags = Array.from(new Set(notes.flatMap((n) => n.tags || []))).sort();

  const selectedNote = notes.find((n) => n.id === selectedNoteId);

  const commandsList = [
    { label: "Paragraph", icon: AlignLeft, type: "text" as const, desc: "Start writing plain text", hint: "Text", category: "Basic Blocks" },
    { label: "Heading 1", icon: Heading1, type: "h1" as const, desc: "Large section header", hint: "#", category: "Basic Blocks" },
    { label: "Heading 2", icon: Heading2, type: "h2" as const, desc: "Medium section header", hint: "##", category: "Basic Blocks" },
    { label: "Heading 3", icon: Heading3, type: "h3" as const, desc: "Small section header", hint: "###", category: "Basic Blocks" },
    { label: "Bulleted List", icon: List, type: "ul" as const, desc: "Create a simple bulleted list", hint: "-", category: "Basic Blocks" },
    { label: "Numbered List", icon: ListOrdered, type: "ol" as const, desc: "Create a list with sequential numbering", hint: "1.", category: "Basic Blocks" },
    { label: "Todo Checklist", icon: CheckSquare, type: "todo" as const, desc: "Track tasks with checkable boxes", hint: "[]", category: "Basic Blocks" },
    { label: "Blockquote", icon: QuoteIcon, type: "quote" as const, desc: "Insert a stylized quote block", hint: ">", category: "Basic Blocks" },
    { label: "Code Block", icon: CodeIcon, type: "code" as const, desc: "Write formatted source code", hint: "```", category: "Media & Layout" },
    { label: "Divider Line", icon: Minus, type: "divider" as const, desc: "Separate document sections", hint: "---", category: "Media & Layout" },
    { label: "Drawing Board", icon: Activity, type: "drawing" as const, desc: "Sketch illustrations inline", hint: "Draw", category: "Media & Layout" },
    { label: "Image Block", icon: ImageIcon, type: "image" as const, desc: "Embed an image block", hint: "Image", category: "Media & Layout" },
    { label: "Table Grid", icon: Grid, type: "table" as const, desc: "Organize data in rows and columns", hint: "Table", category: "Media & Layout" },
  ];

  const filteredCommands = commandsList.filter((c) =>
    c.label.toLowerCase().includes(slashSearchQuery.toLowerCase()) ||
    c.desc.toLowerCase().includes(slashSearchQuery.toLowerCase())
  );

  return (
    <div 
      className="notes-workspace-container" 
      style={{ 
        display: "grid",
        gridTemplateColumns: notesListCollapsed ? "1fr" : `${sidebarWidth}px 1fr`,
        height: "calc(100vh - 72px)",
        position: "relative",
        transition: isResizing ? "none" : "grid-template-columns 0.25s cubic-bezier(0.4, 0, 0.2, 1)"
      }}
    >
      {/* COLLAPSIBLE SIDEBAR */}
      <aside 
        className={`panel notes-list-panel ${notesListCollapsed ? "collapsed" : ""}`}
        style={{
          width: notesListCollapsed ? "0px" : `${sidebarWidth}px`,
          position: "relative",
          display: notesListCollapsed ? "none" : "flex"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "14px", margin: 0, fontWeight: 750, color: "var(--ink)", display: "flex", alignItems: "center", gap: "6px" }}>
            <FolderOpen size={16} style={{ color: "var(--accent)" }} /> Workspace
          </h2>
          <button 
            className="new-note" 
            onClick={() => setNewNoteModalOpen(true)}
            style={{ padding: "5px 8px", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px" }}
          >
            <Plus size={12} /> New Note
          </button>
        </div>

        {/* Search & Sort Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div style={{ position: "relative", width: "100%" }}>
            <Search size={13} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search workspaces..."
              style={{ width: "100%", padding: "7px 10px 7px 28px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)", color: "var(--ink)", fontSize: "12px", outline: "none" }}
            />
          </div>
          
          {/* Sorting Dropdown */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", color: "var(--muted)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
              <ArrowUpDown size={11} /> Sort:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "updated" | "title")}
              style={{ border: 0, background: "transparent", color: "var(--ink)", fontWeight: "bold", cursor: "pointer", fontSize: "11px", outline: "none" }}
            >
              <option value="updated">Recent Updated</option>
              <option value="title">Alphabetical</option>
            </select>
          </div>
        </div>

        {/* Dynamic Folders Sidebar Navigation */}
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }} className="notes-scroll">
          
          {/* 1. PINNED NOTES */}
          {pinnedNotes.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button 
                onClick={() => setCollapsedSections({ ...collapsedSections, pinned: !collapsedSections.pinned })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: 0, background: "transparent", width: "100%", textAlign: "left", fontSize: "10px", fontWeight: "bold", color: "var(--muted)", padding: "4px 0", cursor: "pointer" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Pin size={11} /> PINNED
                </span>
                {collapsedSections.pinned ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              </button>
              {!collapsedSections.pinned && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", paddingLeft: "6px" }}>
                  {pinnedNotes.map((n) => (
                    <div 
                      key={n.id} 
                      onClick={() => selectNote(n)}
                      style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "6px", cursor: "pointer", background: selectedNoteId === n.id ? "var(--accent-soft)" : "transparent", color: selectedNoteId === n.id ? "var(--accent)" : "var(--ink)", display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{n.title}</span>
                      <Pin size={10} style={{ alignSelf: "center", color: "var(--accent)" }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. FAVORITES */}
          {favoriteNotes.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button 
                onClick={() => setCollapsedSections({ ...collapsedSections, favorites: !collapsedSections.favorites })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: 0, background: "transparent", width: "100%", textAlign: "left", fontSize: "10px", fontWeight: "bold", color: "var(--muted)", padding: "4px 0", cursor: "pointer" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Star size={11} /> FAVORITES
                </span>
                {collapsedSections.favorites ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              </button>
              {!collapsedSections.favorites && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", paddingLeft: "6px" }}>
                  {favoriteNotes.map((n) => (
                    <div 
                      key={n.id} 
                      onClick={() => selectNote(n)}
                      style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "6px", cursor: "pointer", background: selectedNoteId === n.id ? "var(--accent-soft)" : "transparent", color: selectedNoteId === n.id ? "var(--accent)" : "var(--ink)", display: "flex", justifyContent: "space-between" }}
                    >
                      <span style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{n.title}</span>
                      <Star size={10} style={{ alignSelf: "center", color: "#e8893d" }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. FOLDERS */}
          {uniqueFolders.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button 
                onClick={() => setCollapsedSections({ ...collapsedSections, folders: !collapsedSections.folders })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: 0, background: "transparent", width: "100%", textAlign: "left", fontSize: "10px", fontWeight: "bold", color: "var(--muted)", padding: "4px 0", cursor: "pointer" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Folder size={11} /> FOLDERS
                </span>
                {collapsedSections.folders ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              </button>
              {!collapsedSections.folders && (
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", paddingLeft: "6px" }}>
                  <div 
                    onClick={() => setSelectedFolderFilter(null)}
                    style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "6px", cursor: "pointer", background: selectedFolderFilter === null ? "var(--accent-soft)" : "transparent", color: selectedFolderFilter === null ? "var(--accent)" : "var(--ink)" }}
                  >
                    📂 All Folders
                  </div>
                  {uniqueFolders.map((folder) => (
                    <div 
                      key={folder}
                      onClick={() => setSelectedFolderFilter(folder)}
                      style={{ fontSize: "12px", padding: "6px 8px", borderRadius: "6px", cursor: "pointer", background: selectedFolderFilter === folder ? "var(--accent-soft)" : "transparent", color: selectedFolderFilter === folder ? "var(--accent)" : "var(--ink)" }}
                    >
                      📁 {folder}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. ACTIVE NOTES LIST */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
            <span style={{ fontSize: "10px", fontWeight: "bold", color: "var(--muted)", letterSpacing: "0.5px", paddingBottom: "4px" }}>
              {showTrashOnly ? "🗑 TRASH BIN" : "📝 ALL ACTIVE NOTES"}
            </span>
            {sortedNotes.map((note) => {
              const isActive = note.id === selectedNoteId;
              return (
                <div
                  key={note.id}
                  onClick={() => selectNote(note)}
                  style={{
                    padding: "10px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    background: isActive ? "var(--accent-soft)" : "transparent",
                    border: isActive ? "1px solid var(--accent)" : "1px solid transparent",
                    transition: "all 0.15s ease",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3 style={{ fontSize: "13px", fontWeight: isActive ? 700 : 600, margin: 0, color: isActive ? "var(--accent)" : "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {note.title || "Untitled Note"}
                    </h3>
                  </div>
                  <span style={{ fontSize: "9px", color: "var(--muted)" }}>
                    {note.folder ? `Folder: ${note.folder}` : "Unsorted"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 5. TAGS */}
          {allUniqueTags.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <button 
                onClick={() => setCollapsedSections({ ...collapsedSections, tags: !collapsedSections.tags })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", border: 0, background: "transparent", width: "100%", textAlign: "left", fontSize: "10px", fontWeight: "bold", color: "var(--muted)", padding: "4px 0", cursor: "pointer" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Tag size={11} /> TAGS
                </span>
                {collapsedSections.tags ? <ChevronRight size={10} /> : <ChevronDown size={10} />}
              </button>
              {!collapsedSections.tags && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", padding: "6px" }}>
                  <button 
                    onClick={() => setSelectedTag(null)}
                    style={{ fontSize: "11px", background: selectedTag === null ? "var(--accent)" : "var(--bg)", color: selectedTag === null ? "white" : "var(--ink)", border: "1px solid var(--border)", borderRadius: "6px", padding: "3px 7px" }}
                  >
                    All
                  </button>
                  {allUniqueTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                      style={{ fontSize: "11px", background: selectedTag === tag ? "var(--accent)" : "var(--bg)", color: selectedTag === tag ? "white" : "var(--ink)", border: "1px solid var(--border)", borderRadius: "6px", padding: "3px 7px" }}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Sidebar Toggle Bin */}
        <div style={{ borderTop: "1px solid var(--border)", paddingTop: "12px", display: "flex", gap: "8px" }}>
          <button
            onClick={() => setShowTrashOnly(!showTrashOnly)}
            style={{
              flex: 1,
              padding: "8px",
              fontSize: "12px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: showTrashOnly ? "var(--accent-soft)" : "transparent",
              color: showTrashOnly ? "var(--accent)" : "var(--ink)",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px"
            }}
          >
            🗑 {showTrashOnly ? "Active Notes" : "View Trash"}
          </button>
        </div>

        {/* Resizer Handle */}
        {!notesListCollapsed && !isFocusMode && (
          <div
            onMouseDown={startResizing}
            className="sidebar-resizer"
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              width: "4px",
              cursor: "col-resize",
              background: "transparent",
              transition: "background 0.2s ease",
              zIndex: 10
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          />
        )}
      </aside>

      {/* RIGHT EDITOR PANEL */}
      <main className="panel note-editor-panel" style={{ display: "flex", flexDirection: "column", padding: 0, height: "100%", width: "100%", overflow: "hidden", border: 0, background: "var(--surface)" }}>
        {selectedNoteId && selectedNote ? (
          <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
            
            {/* Header: Actions / Title indicators / Autosave indicators */}
            <div 
              className="workspace-header"
              style={{ padding: "14px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {/* Notes List Sidebar Toggle button */}
                <button
                  onClick={toggleNotesList}
                  className="workspace-sidebar-toggle"
                  style={{ 
                    border: "1px solid var(--border)", 
                    borderRadius: "6px", 
                    background: "var(--bg)", 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center", 
                    height: "30px", 
                    width: "30px",
                    marginRight: "6px",
                    cursor: "pointer",
                    color: "var(--ink)"
                  }}
                  title={notesListCollapsed ? "Show Workspace Sidebar" : "Hide Workspace Sidebar"}
                >
                  <Menu size={14} />
                </button>

                {/* Clean top path */}
                <span className="workspace-breadcrumbs" style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "500", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <FileText size={12} style={{ color: "var(--accent)" }} />
                  <span>Workspace</span>
                  <span style={{ color: "#d1cde0" }}>/</span>
                  <span style={{ color: "var(--ink)", fontWeight: "600" }}>{selectedNote.title || "Untitled Note"}</span>
                </span>
                
                <div className="workspace-fav-pin" style={{ display: "flex", gap: "4px", marginLeft: "12px" }}>
                  <button 
                    onClick={() => handleToggleState(selectedNoteId, "isPinned")}
                    style={{ border: 0, background: "transparent", color: selectedNote.isPinned ? "var(--accent)" : "var(--muted)", cursor: "pointer" }}
                    title="Pin note"
                  >
                    <Pin size={13} />
                  </button>
                  <button 
                    onClick={() => handleToggleState(selectedNoteId, "isFavorite")}
                    style={{ border: 0, background: "transparent", color: selectedNote.isFavorite ? "#e8893d" : "var(--muted)", cursor: "pointer" }}
                    title="Favorite note"
                  >
                    <Star size={13} />
                  </button>
                </div>
              </div>

              {/* Status indicator / Trash controls */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {/* Editor Width preference controller */}
                <select
                  value={editorWidth}
                  className="workspace-width-select"
                  onChange={(e) => handleWidthChange(e.target.value as "reading" | "comfort" | "full")}
                  style={{
                    height: "30px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    background: "var(--bg)",
                    color: "var(--ink)",
                    fontSize: "11px",
                    padding: "0 8px",
                    fontWeight: "500",
                    cursor: "pointer",
                    outline: "none"
                  }}
                  title="Editor Writing Width Preference"
                >
                  <option value="reading">Reading Width (720px)</option>
                  <option value="comfort">Comfort Width (1000px)</option>
                  <option value="full">Full Width (100%)</option>
                </select>

                {/* Workspace Mode controller (Document, Canvas, Diagram) */}
                <select
                  value={workspaceMode}
                  className="workspace-view-mode-select"
                  onChange={(e) => setWorkspaceMode(e.target.value as "document" | "canvas" | "diagram" | "whiteboard")}
                  style={{
                    height: "30px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    background: "var(--bg)",
                    color: "var(--ink)",
                    fontSize: "11px",
                    padding: "0 8px",
                    fontWeight: "500",
                    cursor: "pointer",
                    outline: "none"
                  }}
                  title="Workspace View Mode"
                >
                  <option value="document">📝 Document Workspace</option>
                  <option value="canvas">🎨 Infinite Canvas</option>
                  <option value="diagram">📊 Diagram Editor</option>
                  <option value="whiteboard">🎨 Whiteboard Mode</option>
                </select>

                {/* Focus Mode button */}
                <button
                  onClick={() => setIsFocusMode(!isFocusMode)}
                  className="workspace-focus-toggle new-note"
                  style={{
                    padding: "6px 12px",
                    fontSize: "11.5px",
                    background: isFocusMode ? "var(--ink)" : "var(--accent)",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    boxShadow: "none",
                    height: "30px"
                  }}
                  title="Toggle Focus Mode (Alt + F)"
                >
                  <Eye size={12} /> {isFocusMode ? "Exit Focus" : "Focus Mode"}
                </button>

                {/* Save Status indicators */}
                <div className="workspace-autosave-indicator" style={{ fontSize: "11px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                  {saveStatus === "saving" && (
                    <>
                      <LoaderCircle className="spin" size={12} style={{ color: "var(--accent)" }} />
                      <span>Saving to cloud...</span>
                    </>
                  )}
                  {saveStatus === "saved" && (
                    <>
                      <Check size={12} style={{ color: "#34a878" }} />
                      <span style={{ color: "#34a878", fontWeight: "bold" }}>Saved</span>
                    </>
                  )}
                  {saveStatus === "offline" && (
                    <>
                      <WifiOff size={12} style={{ color: "#e8893d" }} />
                      <span style={{ color: "#e8893d" }}>Offline</span>
                    </>
                  )}
                  {saveStatus === "error" && (
                    <>
                      <CloudLightning size={12} style={{ color: "#ff5e5e" }} />
                      <span style={{ color: "#ff5e5e" }}>Save Failed</span>
                    </>
                  )}
                </div>

                {selectedNote.isTrash ? (
                  <div className="workspace-trash-actions" style={{ display: "flex", gap: "8px" }}>
                    <button 
                      onClick={() => handleToggleState(selectedNoteId, "isTrash")}
                      className="new-note"
                      style={{ padding: "6px 12px", fontSize: "11px" }}
                    >
                      Restore Note
                    </button>
                    <button 
                      onClick={() => handleHardDelete(selectedNoteId)}
                      className="delete-note-btn"
                      style={{ padding: "6px 12px", background: "#ff5e5e", color: "white", border: 0, borderRadius: "6px", fontSize: "11px" }}
                    >
                      Delete Permanently
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleToggleState(selectedNoteId, "isTrash")}
                    className="workspace-trash-actions"
                    style={{ border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", height: "30px", width: "30px", cursor: "pointer" }}
                    title="Send to Trash"
                  >
                    <Trash2 size={13} style={{ color: "#ff5e5e" }} />
                  </button>
                )}
              </div>
            </div>

            {/* Tags overlay */}
            {selectedNote.tags && selectedNote.tags.length > 0 && (
              <div style={{ padding: "8px 24px", background: "var(--bg)", borderBottom: "1px solid var(--border)", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "10px", fontWeight: "bold", color: "var(--muted)", alignSelf: "center" }}>TAGS:</span>
                {selectedNote.tags.map((tag) => (
                  <span key={tag} style={{ fontSize: "10px", background: "var(--surface)", border: "1px solid var(--border)", color: "var(--ink)", padding: "2px 6px", borderRadius: "4px" }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* BLOCK CANVAS WRITING ENVIRONMENT */}
            {renderWorkspaceContent()}

            {/* Floating Slash menu commands popup */}
            {slashMenuOpen && activeBlockIndex !== null && (
              <div 
                ref={slashMenuRef}
                style={{
                  position: "fixed",
                  bottom: "100px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
                  padding: "8px",
                  zIndex: 100,
                  width: "360px",
                  maxHeight: "340px",
                  display: "flex",
                  flexDirection: "column",
                  animation: "fadeIn 0.15s ease",
                  overflow: "hidden"
                }}
              >
                <input
                  ref={(input) => { if (input) input.focus(); }}
                  value={slashSearchQuery}
                  onChange={(e) => {
                    setSlashSearchQuery(e.target.value);
                    setSelectedCommandIndex(0);
                  }}
                  placeholder="Filter commands..."
                  style={{
                    width: "100%",
                    padding: "6px 10px",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    background: "var(--bg)",
                    color: "var(--ink)",
                    fontSize: "12px",
                    outline: "none",
                    marginBottom: "6px"
                  }}
                  onKeyDown={(e) => {
                    const safeIndex = filteredCommands.length > 0 ? Math.min(selectedCommandIndex, filteredCommands.length - 1) : 0;
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setSlashMenuOpen(false);
                      setSlashSearchQuery("");
                      // Focus active textarea
                      setTimeout(() => {
                        const textAreas = document.querySelectorAll(".editor-canvas-body textarea");
                        if (textAreas && activeBlockIndex !== null && textAreas[activeBlockIndex]) {
                          (textAreas[activeBlockIndex] as HTMLTextAreaElement).focus();
                        }
                      }, 50);
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      if (filteredCommands.length > 0) {
                        setSelectedCommandIndex((prev) => (prev + 3) % filteredCommands.length);
                      }
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      if (filteredCommands.length > 0) {
                        setSelectedCommandIndex((prev) => (prev - 3 + filteredCommands.length) % filteredCommands.length);
                      }
                    } else if (e.key === "ArrowRight") {
                      e.preventDefault();
                      if (filteredCommands.length > 0) {
                        setSelectedCommandIndex((prev) => (prev + 1) % filteredCommands.length);
                      }
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      if (filteredCommands.length > 0) {
                        setSelectedCommandIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
                      }
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const selectedCmd = filteredCommands[safeIndex];
                      if (selectedCmd) {
                        handleSelectBlockType(selectedCmd.type);
                      }
                    } else if (e.key === "Backspace" && slashSearchQuery === "") {
                      setSlashMenuOpen(false);
                      setTimeout(() => {
                        const textAreas = document.querySelectorAll(".editor-canvas-body textarea");
                        if (textAreas && activeBlockIndex !== null && textAreas[activeBlockIndex]) {
                          (textAreas[activeBlockIndex] as HTMLTextAreaElement).focus();
                        }
                      }, 50);
                    }
                  }}
                />
                <div 
                  className="notes-scroll"
                  style={{ 
                    flex: 1, 
                    overflowY: "auto", 
                    display: "grid", 
                    gridTemplateColumns: "repeat(3, 1fr)", 
                    gap: "6px",
                    width: "100%" 
                  }}
                >
                  {filteredCommands.length === 0 ? (
                    <div style={{ gridColumn: "span 3", padding: "12px", fontSize: "11px", color: "var(--muted)", textAlign: "center" }}>No matches</div>
                  ) : (
                    filteredCommands.map((cmd, idx) => {
                      const Icon = cmd.icon;
                      const safeIndex = filteredCommands.length > 0 ? Math.min(selectedCommandIndex, filteredCommands.length - 1) : 0;
                      const isSelected = safeIndex === idx;
                      return (
                        <button
                          key={cmd.label}
                          onClick={() => {
                            handleSelectBlockType(cmd.type as EditorBlock["type"]);
                          }}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            padding: "10px 4px",
                            borderRadius: "8px",
                            border: isSelected ? "1px solid var(--accent)" : "1px solid var(--border)",
                            background: isSelected ? "var(--accent-soft)" : "var(--bg)",
                            color: isSelected ? "var(--accent)" : "var(--ink)",
                            cursor: "pointer",
                            fontSize: "11.5px",
                            transition: "all 0.15s ease",
                            minHeight: "72px"
                          }}
                        >
                          <Icon size={16} style={{ color: isSelected ? "var(--accent)" : "var(--muted)" }} />
                          <span style={{ fontSize: "10.5px", fontWeight: isSelected ? "600" : "500", textAlign: "center" }}>{cmd.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* FLOATING DOCUMENT SEARCH BAR */}
            {docSearchOpen && (
              <div 
                className="workspace-doc-search"
                style={{
                  position: "absolute",
                  top: "65px",
                  right: "24px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
                  padding: "8px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  zIndex: 150,
                  animation: "fadeIn 0.15s ease",
                  width: "320px"
                }}
              >
                <Search size={14} style={{ color: "var(--muted)" }} />
                <input
                  ref={docSearchInputRef}
                  value={docSearchQuery}
                  onChange={(e) => {
                    setDocSearchQuery(e.target.value);
                    setCurrentMatchIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      closeDocSearch();
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      if (docSearchMatches.length > 0) {
                        if (e.shiftKey) {
                          navigateToMatch((currentMatchIndex - 1 + docSearchMatches.length) % docSearchMatches.length);
                        } else {
                          navigateToMatch((currentMatchIndex + 1) % docSearchMatches.length);
                        }
                      }
                    }
                  }}
                  placeholder="Search in note..."
                  style={{
                    flex: 1,
                    border: 0,
                    background: "transparent",
                    color: "var(--ink)",
                    fontSize: "12px",
                    outline: "none"
                  }}
                />
                {docSearchMatches.length > 0 && (
                  <span style={{ fontSize: "11px", color: "var(--muted)", whiteSpace: "nowrap" }}>
                    {currentMatchIndex + 1} of {docSearchMatches.length}
                  </span>
                )}
                {docSearchMatches.length === 0 && docSearchQuery && (
                  <span style={{ fontSize: "11px", color: "#ff5e5e", whiteSpace: "nowrap" }}>
                    No matches
                  </span>
                )}
                <div style={{ display: "flex", gap: "2px", alignItems: "center" }}>
                  <button 
                    onClick={() => {
                      if (docSearchMatches.length > 0) {
                        navigateToMatch((currentMatchIndex - 1 + docSearchMatches.length) % docSearchMatches.length);
                      }
                    }}
                    style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--ink)", padding: "2px", fontSize: "10px" }}
                    title="Previous match (Shift + Enter)"
                  >
                    ▲
                  </button>
                  <button 
                    onClick={() => {
                      if (docSearchMatches.length > 0) {
                        navigateToMatch((currentMatchIndex + 1) % docSearchMatches.length);
                      }
                    }}
                    style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--ink)", padding: "2px", fontSize: "10px" }}
                    title="Next match (Enter)"
                  >
                    ▼
                  </button>
                  <button 
                    onClick={closeDocSearch}
                    style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--muted)", padding: "2px", marginLeft: "4px", fontSize: "10px" }}
                    title="Close search (Esc)"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Note metadata footer */}
            <div style={{ padding: "10px 24px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--muted)" }}>
              <span>Created: {new Date(selectedNote.createdAt).toLocaleDateString()}</span>
              <span>Updated: {new Date(selectedNote.updatedAt).toLocaleTimeString()}</span>
            </div>

          </div>
        ) : (
          /* Empty state: Select note */
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", padding: "40px", textAlign: "center" }}>
            <FileText size={48} style={{ color: "var(--accent)", opacity: 0.3, marginBottom: "16px" }} />
            <h3 style={{ fontSize: "16px", margin: "0 0 8px", fontWeight: 700 }}>Workspace Canvas</h3>
            <p style={{ color: "var(--muted)", fontSize: "13px", margin: "0 0 20px", maxWidth: "300px" }}>
              Choose a page from your sidebar, or create a brand new note to begin writing.
            </p>
            <button className="new-note" onClick={() => setNewNoteModalOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Plus size={16} /> Create a page
            </button>
          </div>
        )}
      </main>

      {/* DRAWING CANVAS BOARD MODAL FULLSCREEN */}
      {activeDrawingBlockId !== null && (
        (() => {
          const drawingBlock = blocks.find((b) => b.id === activeDrawingBlockId);
          if (!drawingBlock) return null;
          return (
            <DrawingCanvas
              initialElements={drawingBlock.drawingData || []}
              onClose={() => setActiveDrawingBlockId(null)}
              onSave={handleSaveDrawing}
            />
          );
        })()
      )}

      {/* NEW NOTE EXPERIENCE MODAL */}
      {newNoteModalOpen && (
        <div 
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
            display: "grid",
            placeItems: "center",
            zIndex: 100
          }}
        >
          <div 
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "16px",
              width: "min(100% - 32px, 420px)",
              padding: "28px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0, color: "var(--ink)" }}>Create new Page</h3>
              <button onClick={() => setNewNoteModalOpen(false)} style={{ border: 0, background: "transparent", color: "var(--muted)", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--ink)", display: "flex", flexDirection: "column", gap: "6px" }}>
                Page Title
                <input
                  ref={newNoteTitleRef}
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  onKeyDown={handleModalKeyDown}
                  placeholder="Enter page title..."
                  style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--ink)", outline: "none" }}
                />
              </label>

              <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--ink)", display: "flex", flexDirection: "column", gap: "6px" }}>
                Folder Path (Optional)
                <input
                  value={newNoteFolder}
                  onChange={(e) => setNewNoteFolder(e.target.value)}
                  onKeyDown={handleModalKeyDown}
                  placeholder="e.g. Work, Learn, Design"
                  style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--ink)", outline: "none" }}
                />
              </label>

              <label style={{ fontSize: "12px", fontWeight: "bold", color: "var(--ink)", display: "flex", flexDirection: "column", gap: "6px" }}>
                Tags (Optional, comma separated)
                <input
                  value={newNoteTags}
                  onChange={(e) => setNewNoteTags(e.target.value)}
                  onKeyDown={handleModalKeyDown}
                  placeholder="e.g. task, study, draft"
                  style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--ink)", outline: "none" }}
                />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
              <button
                onClick={() => setNewNoteModalOpen(false)}
                style={{ padding: "10px 16px", border: "1px solid var(--border)", borderRadius: "8px", background: "transparent", color: "var(--ink)", fontWeight: "bold", fontSize: "13px" }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNote}
                style={{ padding: "10px 18px", border: 0, borderRadius: "8px", background: "var(--accent)", color: "white", fontWeight: "bold", fontSize: "13px" }}
              >
                Create Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOAT EXIT FOCUS CONTROLLER */}
      <button
        onClick={() => setIsFocusMode(false)}
        className="workspace-float-exit"
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          padding: "10px 20px",
          borderRadius: "30px",
          border: "1px solid var(--border)",
          background: "var(--surface)",
          color: "var(--ink)",
          fontSize: "12px",
          fontWeight: "bold",
          boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
          zIndex: 90,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          animation: "fadeIn 0.2s ease"
        }}
      >
        <X size={14} /> Exit Focus Mode
      </button>

      {/* LIGHTBOX MODAL OVERLAY */}
      {lightboxImageSrc && (
        <div 
          onClick={() => setLightboxImageSrc(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(8px)",
            display: "grid",
            placeItems: "center",
            zIndex: 200,
            cursor: "zoom-out",
            animation: "fadeIn 0.15s ease"
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={lightboxImageSrc} 
            alt="Fullscreen preview" 
            style={{ maxHeight: "88vh", maxWidth: "88vw", objectFit: "contain", borderRadius: "12px", boxShadow: "0 20px 50px rgba(0,0,0,0.4)" }} 
          />
        </div>
      )}
    </div>
  );
}
