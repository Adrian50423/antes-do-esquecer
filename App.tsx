
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from './components/Button';
import { generateStoryText, generateSceneImage, generateNarration, decodeAudio } from './services/geminiService';
import { CULTURAL_ARCHIVE } from './services/culturalArchive';
import { Story, GenerationStatus } from './types';
import { 
  Sparkles, MapPin, Users, ScrollText, 
  Landmark, Award, Library, Heart,
  Search, X, CheckCircle2, Volume2, ChevronDown, ChevronUp, Share2, ArrowLeft, 
  Book as BookIcon, ChevronRight, Info, Music, ShieldCheck, Sun, Globe, History, PauseCircle, Loader2, List, Filter
} from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'STORIES' | 'LEGENDS' | 'ABOUT'>('STORIES');
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [bookSubTab, setBookSubTab] = useState<'NARRATIVES' | 'INFO'>('NARRATIVES');
  const [prompt, setPrompt] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [aiStories, setAiStories] = useState<Story[]>([]);
  const [expandedStoryId, setExpandedStoryId] = useState<string | null>(null);
  const [showIndex, setShowIndex] = useState(false);
  const [showInvocator, setShowInvocator] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  const [favorites, setFavorites] = useState<string[]>(() => JSON.parse(localStorage.getItem('fav_stories') || '[]'));
  const [readStories, setReadStories] = useState<string[]>(() => JSON.parse(localStorage.getItem('read_stories') || '[]'));

  useEffect(() => {
    localStorage.setItem('fav_stories', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('read_stories', JSON.stringify(readStories));
  }, [readStories]);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
  };

  const markAsRead = (id: string) => {
    if (!readStories.includes(id)) {
      setReadStories(prev => [...prev, id]);
    }
  };

  const allStories = useMemo(() => [...CULTURAL_ARCHIVE, ...aiStories], [aiStories]);

  const ethnicGroups = useMemo(() => {
    return Array.from(new Set(allStories.map(s => s.ethnicGroup).filter(Boolean))) as string[];
  }, [allStories]);

  const filteredStories = useMemo(() => {
    const term = searchTerm.toLowerCase();
    
    return allStories.filter(s => {
      const matchesSearch = !term || 
        s.title.toLowerCase().includes(term) ||
        s.ethnicGroup?.toLowerCase().includes(term) ||
        s.region?.toLowerCase().includes(term) ||
        s.parts.some(p => p.text.toLowerCase().includes(term));
      
      const matchesBook = searchTerm ? true : (selectedBook ? s.ethnicGroup === selectedBook : true);
      const matchesCategory = !selectedCategory || s.category === selectedCategory;
      
      return matchesSearch && matchesBook && matchesCategory;
    });
  }, [searchTerm, selectedBook, selectedCategory, allStories]);

  const handleOpenBook = (eth: string, storyIdToExpand?: string) => {
    setSelectedBook(eth);
    setBookSubTab('NARRATIVES');
    setSearchTerm('');
    setShowIndex(false);
    setActiveTab('STORIES');
    if (storyIdToExpand) {
      setExpandedStoryId(storyIdToExpand);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToLibrary = () => {
    setSelectedBook(null);
    setExpandedStoryId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setStatus(GenerationStatus.WRITING);
    try {
      const storyData = await generateStoryText(prompt);
      const illustratedParts = await Promise.all(storyData.parts.map(async p => ({
        ...p,
        imageUrl: await generateSceneImage(p.imagePrompt || storyData.title)
      })));

      const newStory: Story = {
        id: `ai-${Date.now()}`,
        ...storyData,
        parts: illustratedParts,
        sourceType: 'AI_INSPIRED',
        createdAt: Date.now(),
        audioBase64: ""
      };
      setAiStories(prev => [newStory, ...prev]);
      setShowInvocator(false);
      handleOpenBook(newStory.ethnicGroup || 'Desconhecido', newStory.id);
      setStatus(GenerationStatus.COMPLETED);
      setPrompt('');
    } catch (error) {
      console.error(error);
      setStatus(GenerationStatus.ERROR);
    }
  };

  const groupedStories = useMemo(() => {
    return allStories.reduce((acc, story) => {
      const key = story.ethnicGroup || 'Diversos';
      if (!acc[key]) acc[key] = [];
      acc[key].push(story);
      return acc;
    }, {} as Record<string, Story[]>);
  }, [allStories]);

  const categories = ["TRADITIONAL", "HISTORY", "ETHNIC", "WISDOM"];

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-gray-200">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#bf953f] via-[#fcf6ba] to-[#aa771c] fixed top-0 z-[100]" />

      <header className="sticky top-1.5 z-50 bg-black/95 backdrop-blur-xl border-b border-[#2d1b0e] px-6 py-4 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 cursor-pointer group" onClick={handleBackToLibrary}>
            <div className="w-12 h-12 bg-gradient-to-br from-[#4a2c16] to-[#2d1b0e] rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform border border-yellow-700/30">
              <ScrollText className="text-yellow-500 w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-serif gold-gradient font-bold tracking-tighter uppercase leading-none">Antes do Esquecimento</h1>
              <span className="text-[10px] uppercase tracking-[0.3em] text-yellow-600/60 font-black">Arquivo Cultural Africano</span>
            </div>
          </div>

          <div className="flex-1 max-w-lg relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-yellow-700/50 group-focus-within:text-yellow-500 transition-colors" />
            <input 
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar memórias ou povos..."
              className="w-full bg-[#1a0f0a] border border-[#4a2c16] rounded-full pl-12 pr-10 py-2.5 text-sm focus:ring-1 focus:ring-yellow-500/50 outline-none transition-all placeholder:text-gray-700 text-yellow-100"
            />
            {searchTerm && <X className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 cursor-pointer hover:text-yellow-500" onClick={() => setSearchTerm('')} />}
          </div>

          <nav className="flex gap-8 text-[10px] uppercase tracking-[0.2em] font-black text-gray-500">
            {[
              { id: 'STORIES', label: 'Biblioteca' },
              { id: 'LEGENDS', label: 'Lendas' },
              { id: 'ABOUT', label: 'Manifesto' }
            ].map((tab) => (
              <button 
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setSearchTerm(''); if(tab.id === 'STORIES') setSelectedBook(null); }}
                className={`transition-colors relative py-1 ${activeTab === tab.id ? 'text-yellow-500' : 'hover:text-yellow-200'}`}
              >
                {tab.label}
                {activeTab === tab.id && <div className="absolute -bottom-1 left-0 w-full h-0.5 bg-yellow-600 animate-slide-in-nav" />}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        {activeTab === 'STORIES' && (
          <div className="fade-in-up">
            {!searchTerm && !selectedBook ? (
              <div className="space-y-12">
                <header className="text-center space-y-6">
                  <div className="flex justify-center gap-4 mb-4">
                     <Sun className="text-yellow-600 w-8 h-8 opacity-40" />
                     <Library className="text-yellow-600 w-10 h-10" />
                     <Sun className="text-yellow-600 w-8 h-8 opacity-40" />
                  </div>
                  <h2 className="text-5xl md:text-8xl font-serif gold-gradient italic tracking-tighter">Biblioteca Ancestral</h2>
                  <p className="text-yellow-800/60 uppercase tracking-[0.4em] text-[10px] font-black">Toque em um livro ou explore o índice de histórias</p>
                  
                  <div className="pt-4">
                    <button 
                      onClick={() => setShowIndex(!showIndex)}
                      className="flex items-center gap-3 mx-auto px-6 py-2 rounded-full border border-yellow-900/30 text-yellow-600 hover:bg-yellow-950/20 transition-all uppercase text-[10px] font-black tracking-widest"
                    >
                      <List className="w-4 h-4" /> {showIndex ? 'Esconder Mapa do Acervo' : 'Ver Mapa do Acervo'}
                    </button>
                  </div>
                </header>

                {showIndex && (
                  <div className="bg-[#0d0d0d] border border-yellow-900/10 rounded-[2.5rem] p-10 md:p-16 animate-fade-in mb-12 shadow-inner">
                    <h3 className="text-center text-yellow-500 font-serif text-3xl mb-12 italic">Índice de Memórias Catalogadas</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-16">
                      {Object.entries(groupedStories).sort(([a], [b]) => a.localeCompare(b)).map(([eth, stories]) => (
                        <div key={eth} className="space-y-6">
                          <h4 className="flex items-center gap-4 text-yellow-600/80 font-black uppercase text-[11px] tracking-[0.3em] border-b border-yellow-900/10 pb-4">
                            <Users className="w-4 h-4" /> {eth}
                          </h4>
                          <ul className="space-y-4">
                            {stories.map(s => (
                              <li key={s.id}>
                                <button 
                                  onClick={() => handleOpenBook(s.ethnicGroup!, s.id)}
                                  className="group flex items-start gap-4 text-left hover:translate-x-1 transition-transform"
                                >
                                  {s.sourceType === 'REAL_ARCHIVE' ? 
                                    <Award className="w-3.5 h-3.5 text-yellow-800 mt-0.5 shrink-0" /> : 
                                    <Sparkles className="w-3.5 h-3.5 text-yellow-900/40 mt-0.5 shrink-0" />
                                  }
                                  <span className="text-gray-400 group-hover:text-yellow-500 transition-colors font-serif italic text-lg leading-tight">
                                    {s.title}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10 p-4">
                  {ethnicGroups.sort().map(eth => (
                    <div 
                      key={eth} 
                      onClick={() => handleOpenBook(eth)}
                      className="group cursor-pointer book-shadow bg-[#1a0f0a] border-l-8 border-yellow-700/60 rounded-r-2xl overflow-hidden hover:border-yellow-500 transition-all duration-500 hover:-translate-y-3 relative"
                    >
                      <div className="h-64 bg-gradient-to-br from-[#2d1b0e] to-black p-8 flex flex-col justify-between">
                         <div className="flex justify-between items-start">
                           <Music className="text-yellow-900/40 w-5 h-5 group-hover:text-yellow-500 transition-colors" />
                           <ScrollText className="text-yellow-900/20 w-12 h-12" />
                         </div>
                         <h3 className="text-3xl font-serif text-yellow-600 group-hover:text-yellow-400 transition-colors leading-tight">{eth}</h3>
                      </div>
                      <div className="p-6 bg-[#0d0d0d] border-t border-[#2d1b0e]">
                        <div className="flex items-center gap-3 mb-4">
                           <BookIcon className="w-4 h-4 text-yellow-800" />
                           <span className="text-[9px] text-yellow-800 uppercase tracking-widest font-black">Tomo Cultural</span>
                        </div>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black flex items-center justify-between">
                          Narrativas: <span>{allStories.filter(s => s.ethnicGroup === eth).length}</span>
                        </p>
                        <div className="mt-6 flex items-center justify-end text-yellow-600 group-hover:translate-x-2 transition-transform">
                           <ChevronRight className="w-5 h-5" />
                        </div>
                      </div>
                      <div className="absolute bottom-0 left-0 w-full h-1 african-divider opacity-20" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-16">
                <div className="space-y-10">
                  <div className="flex items-center justify-between border-b border-[#2d1b0e] pb-10">
                    <button 
                      onClick={handleBackToLibrary}
                      className="flex items-center gap-3 text-yellow-600 hover:text-yellow-400 transition-colors uppercase text-[10px] font-black tracking-[0.3em] group"
                    >
                      <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" /> Retornar à Biblioteca
                    </button>
                    <div className="flex items-center gap-6">
                       <ShieldCheck className="text-yellow-900/20 w-8 h-8" />
                       <div className="w-32 h-[1px] bg-yellow-900/10" />
                       <Music className="text-yellow-900/20 w-8 h-8" />
                    </div>
                  </div>

                  <div className="text-center space-y-6">
                    <h2 className="text-6xl md:text-9xl font-serif gold-gradient italic leading-none tracking-tighter">{selectedBook || 'Acervo'}</h2>
                    <div className="flex justify-center gap-12 mt-8">
                       {[
                         { id: 'NARRATIVES', label: 'Narrativas', icon: BookIcon },
                         { id: 'INFO', label: 'Informação Ancestral', icon: Info }
                       ].map(sub => (
                         <button 
                           key={sub.id}
                           onClick={() => setBookSubTab(sub.id as any)}
                           className={`flex items-center gap-3 px-8 py-3 rounded-full transition-all border ${bookSubTab === sub.id ? 'bg-yellow-600 text-black border-yellow-500 scale-105 shadow-xl' : 'bg-[#1a0f0a] text-yellow-800/60 border-yellow-900/20 hover:text-yellow-500'}`}
                         >
                           <sub.icon className="w-4 h-4" />
                           <span className="text-[10px] uppercase font-black tracking-widest">{sub.label}</span>
                         </button>
                       ))}
                    </div>
                  </div>
                </div>

                {bookSubTab === 'NARRATIVES' ? (
                  <div className="grid gap-16 animate-fade-in">
                    {filteredStories.length > 0 ? (
                      filteredStories.map((story) => (
                        <StoryCard 
                          key={story.id} 
                          story={story} 
                          isFavorite={favorites.includes(story.id)}
                          isRead={readStories.includes(story.id)}
                          onToggleFavorite={() => toggleFavorite(story.id)}
                          onMarkRead={() => markAsRead(story.id)}
                          initialExpanded={expandedStoryId === story.id}
                        />
                      ))
                    ) : (
                      <div className="text-center py-20 italic text-yellow-800/40 font-serif text-2xl">
                         Nenhuma história sussurrada por este povo ainda...
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto space-y-16 animate-fade-in py-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <InfoBlock 
                        icon={Globe} 
                        title="Geografia & Território" 
                        content={`O povo ${selectedBook} tem suas raízes profundamente ligadas à região de ${filteredStories[0]?.region || 'África Subsariana'}. Sua terra é o palco de séculos de adaptação e harmonia com o ecossistema local.`} 
                      />
                      <InfoBlock 
                        icon={History} 
                        title="Contexto Histórico" 
                        content={`Historicamente reconhecidos por sua resiliência e organização social, os ${selectedBook} mantiveram viva sua herança através da oralidade, enfrentando os desafios do tempo e preservando suas leis ancestrais.`} 
                      />
                      <InfoBlock 
                        icon={ShieldCheck} 
                        title="Simbolismo & Arte" 
                        content="A iconografia desta etnia é rica em padrões geométricos que representam a fertilidade, a coragem e a proteção dos antepassados. Cada traço em suas máscaras e tecidos carrega um código de honra." 
                      />
                      <InfoBlock 
                        icon={Music} 
                        title="Tradição Oral" 
                        content="O som dos tambores e as canções de trabalho não são apenas entretenimento, mas sim o veículo pelo qual a sabedoria é transmitida de avós para netos em sessões rituais sob o luar." 
                      />
                    </div>
                    <div className="african-divider opacity-30 mt-10" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'LEGENDS' && (
          <div className="fade-in-up space-y-12">
            <header className="text-center space-y-6 max-w-4xl mx-auto">
              <Sun className="text-yellow-600 w-12 h-12 mx-auto" />
              <h2 className="text-5xl md:text-8xl font-serif gold-gradient italic tracking-tighter">Pergaminho de Lendas</h2>
              <p className="text-gray-400 text-lg md:text-xl font-serif italic">Navegue pelas vozes eternas que moldam o amanhã. O feed ancestral une o antigo ao novo.</p>
              
              <div className="flex flex-wrap justify-center gap-4 pt-8">
                <button 
                  onClick={() => setShowInvocator(!showInvocator)}
                  className={`flex items-center gap-3 px-8 py-3 rounded-full border border-yellow-500/30 transition-all ${showInvocator ? 'bg-yellow-600 text-black' : 'text-yellow-500 hover:bg-yellow-950/20'}`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="text-[10px] uppercase font-black tracking-widest">Sussurro do Griot</span>
                </button>
                {categories.map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                    className={`px-6 py-2 rounded-full text-[9px] uppercase font-black tracking-widest border transition-all ${selectedCategory === cat ? 'bg-yellow-900/40 text-yellow-100 border-yellow-500' : 'bg-transparent text-gray-600 border-gray-800 hover:border-yellow-900/50'}`}
                  >
                    {cat === 'TRADITIONAL' ? 'Tradição' : cat === 'HISTORY' ? 'História' : cat === 'ETHNIC' ? 'Etnias' : 'Sabedoria'}
                  </button>
                ))}
              </div>
            </header>

            {showInvocator && (
              <div className="max-w-3xl mx-auto bg-[#0d0d0d] border border-yellow-900/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden animate-fade-in">
                <div className="flex justify-between items-center mb-8">
                   <h4 className="text-[10px] uppercase font-black tracking-widest text-yellow-600">Invocar Nova Memória</h4>
                   <X className="w-5 h-5 text-gray-600 cursor-pointer hover:text-white" onClick={() => setShowInvocator(false)} />
                </div>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Sobre qual segredo ancestral o Griot deve falar? Ex: A dança da chuva no deserto..."
                  className="w-full bg-transparent border-none focus:ring-0 text-2xl text-yellow-100 placeholder:text-yellow-900/20 h-32 resize-none font-serif outline-none mb-6"
                />
                <Button 
                  onClick={handleGenerate} 
                  className="w-full !rounded-2xl py-5"
                  isLoading={status === GenerationStatus.WRITING}
                >
                  <Sparkles className="w-5 h-5" /> Invocar Memória
                </Button>
              </div>
            )}

            <div className="grid gap-16 max-w-5xl mx-auto pt-12">
              {filteredStories.map((story) => (
                <StoryCard 
                  key={story.id} 
                  story={story} 
                  isFavorite={favorites.includes(story.id)}
                  isRead={readStories.includes(story.id)}
                  onToggleFavorite={() => toggleFavorite(story.id)}
                  onMarkRead={() => markAsRead(story.id)}
                />
              ))}
              {filteredStories.length === 0 && (
                 <div className="text-center py-20 italic text-yellow-800/40 font-serif text-2xl">
                    As águas do rio estão calmas... nenhuma lenda encontrada com estes critérios.
                 </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ABOUT' && (
          <div className="fade-in-up max-w-4xl mx-auto py-10 space-y-16 text-center">
            <section className="space-y-8">
              <div className="flex justify-center mb-6">
                 <ShieldCheck className="w-16 h-16 text-yellow-600 opacity-50" />
              </div>
              <h2 className="text-6xl font-serif gold-gradient italic leading-none">O Manifesto do Resgate</h2>
              <p className="text-gray-400 text-2xl leading-relaxed font-serif italic max-w-2xl mx-auto">
                "Uma língua é um sistema de memória. Uma cultura é um sistema de vida. Preservar a palavra africana é garantir que o amanhã tenha alma."
              </p>
              <div className="african-divider w-32 mx-auto" />
            </section>
          </div>
        )}
      </main>

      <footer className="py-20 px-6 border-t border-[#2d1b0e] bg-black text-center">
        <h3 className="text-2xl font-serif gold-gradient font-bold uppercase tracking-tighter">Antes do Esquecimento</h3>
        <p className="text-[10px] text-yellow-900/30 font-black uppercase tracking-widest mt-4">© {new Date().getFullYear()} PROJETO GRIOT DIGITAL &bull; MEMÓRIA AFRICANA VIVA</p>
      </footer>
    </div>
  );
};

const InfoBlock: React.FC<{ icon: any, title: string, content: string }> = ({ icon: Icon, title, content }) => (
  <div className="bg-[#111] p-8 rounded-[2rem] border border-yellow-900/10 space-y-4 hover:border-yellow-600/30 transition-all group">
     <div className="flex items-center gap-4 text-yellow-600">
        <Icon className="w-6 h-6 group-hover:scale-110 transition-transform" />
        <h4 className="text-[11px] uppercase font-black tracking-widest">{title}</h4>
     </div>
     <p className="text-gray-400 font-serif italic leading-relaxed text-lg">{content}</p>
  </div>
);

const StoryCard: React.FC<{ 
  story: Story; 
  isFavorite: boolean;
  isRead: boolean;
  onToggleFavorite: () => void;
  onMarkRead: () => void;
  initialExpanded?: boolean;
}> = ({ story, isFavorite, isRead, onToggleFavorite, onMarkRead, initialExpanded }) => {
  const [isExpanded, setIsExpanded] = useState(initialExpanded || false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (initialExpanded) {
      setIsExpanded(true);
      setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 500);
    }
  }, [initialExpanded]);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const { top, height } = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      if (top < windowHeight && top + height > 0) {
        const progress = (windowHeight - top) / (windowHeight + height);
        setScrollProgress(progress);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      stopAudio();
    };
  }, []);

  const stopAudio = () => {
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch(e){}
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleAudioPlayback = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    setIsAudioLoading(true);
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      let base64 = story.audioBase64;
      if (!base64) {
        const fullText = story.parts.map(p => p.text).join(" ");
        base64 = await generateNarration(fullText);
        story.audioBase64 = base64;
      }

      if (base64) {
        const buffer = await decodeAudio(base64);
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtxRef.current.destination);
        source.onended = () => setIsPlaying(false);
        source.start(0);
        audioSourceRef.current = source;
        setIsPlaying(true);
      }
    } catch (error) {
      console.error("Audio failure", error);
    } finally {
      setIsAudioLoading(false);
    }
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
    if (!isRead) onMarkRead();
  };

  const bannerImage = story.parts.find(p => p.imageUrl)?.imageUrl;

  return (
    <article 
      ref={containerRef}
      id={story.id}
      className={`relative group bg-[#0a0a0a] border ${story.sourceType === 'REAL_ARCHIVE' ? 'border-yellow-900/10 hover:border-yellow-600/30' : 'border-[#4a2c16]/30 hover:border-yellow-600/30'} rounded-[3.5rem] transition-all duration-700 shadow-2xl overflow-hidden mb-8`}
    >
      {bannerImage && (
        <div className="relative h-72 md:h-96 overflow-hidden">
          <img 
            src={bannerImage} 
            alt={story.title}
            className="absolute left-0 w-full h-[140%] object-cover grayscale-[0.4] group-hover:grayscale-0 transition-all duration-1000 brightness-[0.6] group-hover:brightness-[0.8]"
            style={{ 
              transform: `translateY(${(scrollProgress - 0.5) * 80}px)`,
              top: '-20%' 
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-black/30" />
          <div className="absolute bottom-8 left-12 flex flex-wrap items-center gap-4 z-10">
            <span className={`px-5 py-2 rounded-full text-[9px] font-black uppercase tracking-widest border ${story.sourceType === 'REAL_ARCHIVE' ? 'bg-yellow-600 text-black border-yellow-400' : 'bg-[#4a2c16] text-yellow-500 border-yellow-900/50'}`}>
              {story.sourceType === 'REAL_ARCHIVE' ? 'Arquivo Real' : 'Griot Digital'}
            </span>
            <div className="flex gap-4 text-[10px] text-yellow-100/70 font-bold uppercase tracking-widest backdrop-blur-xl bg-black/40 px-5 py-2 rounded-full border border-white/5">
              <span className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-yellow-600" /> {story.region}</span>
              <span className="flex items-center gap-2"><Users className="w-3.5 h-3.5 text-yellow-600" /> {story.ethnicGroup}</span>
            </div>
          </div>
        </div>
      )}

      <div className="p-12 md:p-16 flex flex-col gap-8">
        <div className="flex justify-between items-start gap-8">
          <div className="space-y-4 flex-1">
             <h3 className="text-4xl md:text-6xl font-serif text-yellow-500 leading-[1.1] group-hover:gold-gradient transition-all cursor-pointer tracking-tighter" onClick={toggleExpand}>
              {story.title}
            </h3>
            <p className={`text-2xl font-serif text-gray-500 italic leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
              "{story.parts[0].text}"
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
             <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
              className={`p-4 rounded-[1.5rem] transition-all ${isFavorite ? 'bg-yellow-600 text-black shadow-2xl scale-110' : 'bg-[#1a0f0a] text-yellow-900/40 hover:text-yellow-500 border border-yellow-900/10'}`}>
              <Heart className={`w-6 h-6 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            {isRead && <div className="p-4 bg-green-950/20 text-green-500 rounded-[1.5rem] border border-green-900/20"><CheckCircle2 className="w-6 h-6" /></div>}
          </div>
        </div>

        {isExpanded && (
          <div className="space-y-16 animate-fade-in pt-10 border-t border-[#2d1b0e] mt-4">
            {story.parts.slice(1).map((part, i) => (
              <div key={i} className="flex flex-col gap-12">
                <p className="text-xl md:text-3xl font-serif text-gray-300 italic leading-relaxed text-justify max-w-4xl mx-auto">{part.text}</p>
                {part.imageUrl && (
                  <div className="aspect-[21/9] w-full rounded-[3rem] overflow-hidden border border-[#2d1b0e] shadow-2xl relative">
                    <img src={part.imageUrl} className="w-full h-full object-cover grayscale-[0.2] hover:grayscale-0 transition-all duration-1000" alt="Cena cultural" />
                  </div>
                )}
              </div>
            ))}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-16 border-t border-[#2d1b0e]">
              <div className="p-10 bg-[#1a0f0a] rounded-[2.5rem] border border-yellow-900/10 space-y-6">
                <h5 className="text-[10px] uppercase tracking-[0.3em] font-black text-yellow-600 flex items-center gap-3"><Award className="w-5 h-5" /> Significado Ancestral</h5>
                <p className="text-lg text-gray-400 leading-relaxed italic font-serif">Valores de identidade e preservação transmitidos nesta narrativa do povo {story.ethnicGroup}.</p>
              </div>
              <div className="p-10 bg-black/40 rounded-[2.5rem] border border-white/5 space-y-6">
                <h5 className="text-[10px] uppercase tracking-[0.3em] font-black text-gray-600 flex items-center gap-3"><Landmark className="w-5 h-5" /> Referência & Origem</h5>
                <p className="text-sm text-gray-500 font-mono italic">{story.sourceReference || "Tradição Oral Catalogada"}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-center pt-8 border-t border-[#2d1b0e] gap-6">
           <Button variant="ghost" onClick={toggleExpand} className="!text-[11px] uppercase font-black tracking-[0.2em] text-yellow-600 hover:text-yellow-400 group/btn transition-all px-0">
             {isExpanded ? <><ChevronUp className="w-4 h-4" /> Recolher Memória</> : <><ChevronDown className="w-4 h-4" /> Ler Narrativa Completa</>}
           </Button>
           <div className="flex items-center gap-8">
             <button 
               onClick={handleAudioPlayback}
               disabled={isAudioLoading}
               className="flex items-center gap-2.5 text-[11px] font-black uppercase text-yellow-900/40 hover:text-yellow-600 transition-all tracking-widest disabled:opacity-30"
             >
               {isAudioLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : isPlaying ? <PauseCircle className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
               {isPlaying ? "Pausar Griot" : "Griot Áudio"}
             </button>
             <button className="flex items-center gap-2.5 text-[11px] font-black uppercase text-yellow-900/40 hover:text-yellow-600 transition-all tracking-widest">
               <Share2 className="w-5 h-5" /> Compartilhar
             </button>
           </div>
        </div>
      </div>
    </article>
  );
};

export default App;
