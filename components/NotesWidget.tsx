import React, { useState, useRef, useEffect } from 'react';
import { Note } from '../types';
import { Icons } from '../constants';

interface NotesWidgetProps {
  notes: Note[];
  onAddNote: (content: string) => void;
}

const NotesWidget: React.FC<NotesWidgetProps> = ({ notes, onAddNote }) => {
  const [newNote, setNewNote] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when notes change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [notes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newNote.trim()) {
      onAddNote(newNote.trim());
      setNewNote('');
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h3 className="font-semibold text-white flex items-center gap-2">
          <Icons.Clipboard className="w-4 h-4 text-guardian-safe" />
          Care Log
        </h3>
        <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded-full">{notes.length} entries</span>
      </div>

      {/* Scrollable List */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4 scroll-smooth min-h-0"
      >
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm italic opacity-50">
            <span>No notes recorded.</span>
          </div>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="bg-white/5 border border-white/5 rounded-lg p-3 group hover:bg-white/10 transition-colors">
              <div className="flex justify-between items-start mb-1">
                <span className="text-xs font-bold text-guardian-safe">{note.author}</span>
                <span className="text-[10px] text-gray-500">
                  {note.timestamp.toLocaleDateString([], { month: 'short', day: 'numeric' })} • {note.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">{note.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="relative flex-shrink-0">
        <input
          type="text"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          placeholder="Add a care note..."
          className="w-full bg-[#0F141C] border border-white/10 rounded-xl py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:ring-1 focus:ring-guardian-safe placeholder-gray-600 shadow-inner"
        />
        <button
          type="submit"
          disabled={!newNote.trim()}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1.5 rounded-lg bg-guardian-safe hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Icons.Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default NotesWidget;