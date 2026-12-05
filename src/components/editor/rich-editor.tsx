"use client";

import { TableKit } from "@tiptap/extension-table";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Columns3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Rows3,
  Table2,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import { forwardRef, useImperativeHandle, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface RichEditorHandle {
  /** Insert text (e.g. a {blank}) where the cursor is. */
  insertText: (text: string) => void;
  /** Replace the whole email, e.g. after renaming a blank. */
  setHtml: (html: string) => void;
}

export interface RichEditorChange {
  html: string;
  /** Plain text, paragraphs separated by blank lines. */
  text: string;
}

/** Content styles shared by the editor and the email previews. */
export const EMAIL_CONTENT_CLASS =
  "text-sm leading-relaxed [&_a]:text-signal-ink [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-0 [&_p+p]:mt-3 [&_table]:my-3 [&_table]:border-collapse [&_td]:border [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:bg-secondary [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_li_p]:my-0 [&_:is(ul,ol,table,h1,h2,h3,blockquote)+p]:mt-3 [&_p+:is(ul,ol,table,h1,h2,h3,blockquote)]:mt-3";

function textOf(editor: Editor): string {
  return editor.getText({ blockSeparator: "\n\n" }).trim();
}

export const RichEditor = forwardRef<
  RichEditorHandle,
  {
    initialHtml: string;
    onChange: (change: RichEditorChange) => void;
    label: string;
    minHeight?: string;
    /** Extra buttons shown at the end of the toolbar. */
    toolbarEnd?: ReactNode;
  }
>(function RichEditor(
  { initialHtml, onChange, label, minHeight = "16rem", toolbarEnd },
  ref,
) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto"],
        },
      }),
      TableKit.configure({ table: { resizable: false } }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        class: cn(
          "px-3.5 py-3 outline-none max-w-none overflow-x-auto",
          EMAIL_CONTENT_CLASS,
        ),
        style: `min-height:${minHeight}`,
      },
    },
    onCreate: ({ editor }) =>
      onChange({ html: editor.getHTML(), text: textOf(editor) }),
    onUpdate: ({ editor }) =>
      onChange({ html: editor.getHTML(), text: textOf(editor) }),
  });

  useImperativeHandle(
    ref,
    () => ({
      insertText: (text) => editor?.chain().focus().insertContent(text).run(),
      setHtml: (html) => {
        editor?.commands.setContent(html, { emitUpdate: true });
      },
    }),
    [editor],
  );

  return (
    <div className="bg-card focus-within:border-foreground/50 focus-within:ring-ring/30 overflow-hidden rounded-2xl border transition-colors focus-within:ring-2">
      {editor ? (
        <Toolbar editor={editor} end={toolbarEnd} />
      ) : (
        <div className="h-11 border-b" />
      )}
      <EditorContent editor={editor} />
    </div>
  );
});

function Toolbar({ editor, end }: { editor: Editor; end?: ReactNode }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      bullet: editor.isActive("bulletList"),
      ordered: editor.isActive("orderedList"),
      link: editor.isActive("link"),
      table: editor.isActive("table"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  function setLink() {
    const current = editor.getAttributes("link").href as string | undefined;
    const input = window.prompt(
      "Link address (leave empty to remove)",
      current ?? "https://",
    );
    if (input === null) return;
    const href = input.trim();
    if (!href || href === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    const safe = /^(https?:\/\/|mailto:)/i.test(href)
      ? href
      : `https://${href}`;
    if (editor.state.selection.empty && !state.link) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href: safe } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: safe })
        .run();
    }
  }

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="bg-secondary/50 flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1"
    >
      <Tool
        label="Bold"
        active={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold />
      </Tool>
      <Tool
        label="Italic"
        active={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic />
      </Tool>
      <Tool
        label="Underline"
        active={state.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <Underline />
      </Tool>
      <Divider />
      <Tool
        label="Bulleted list"
        active={state.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List />
      </Tool>
      <Tool
        label="Numbered list"
        active={state.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered />
      </Tool>
      <Tool label="Link" active={state.link} onClick={setLink}>
        <Link2 />
      </Tool>
      <Divider />
      {state.table ? (
        <>
          <Tool
            label="Add row"
            onClick={() => editor.chain().focus().addRowAfter().run()}
          >
            <Rows3 />
          </Tool>
          <Tool
            label="Add column"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          >
            <Columns3 />
          </Tool>
          <Tool
            label="Delete table"
            onClick={() => editor.chain().focus().deleteTable().run()}
          >
            <Trash2 />
          </Tool>
        </>
      ) : (
        <Tool
          label="Insert table"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          <Table2 />
        </Tool>
      )}
      <Divider />
      <Tool
        label="Undo"
        disabled={!state.canUndo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 />
      </Tool>
      <Tool
        label="Redo"
        disabled={!state.canRedo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 />
      </Tool>
      {end ? (
        <div className="ml-auto flex items-center gap-1">{end}</div>
      ) : null}
    </div>
  );
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "text-muted-foreground hover:bg-background hover:text-foreground grid size-8 place-items-center rounded-lg transition-colors disabled:opacity-35 [&_svg]:size-4",
        active && "bg-background text-foreground shadow-xs",
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="bg-border mx-1 h-5 w-px" />;
}
