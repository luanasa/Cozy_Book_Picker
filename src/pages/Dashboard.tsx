import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import { Book } from '@/types/book';
import { Button } from '@/components/ui/button';
import { BookCard } from '@/components/BookCard';
import { BookFormDialog } from '@/components/BookFormDialog';
import { useToast } from '@/hooks/use-toast';
import { LogOut, Plus, BookOpen, Sparkles, Coffee } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const Dashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<string | null>(null);
  const [pickedBook, setPickedBook] = useState<Book | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'reading' | 'finished'>('all');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchBooks();
    }
  }, [user]);

  const fetchBooks = async () => {
    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBooks(data || []);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar livros',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  const handleSaveBook = async (bookData: Partial<Book>) => {
    try {
      if (selectedBook) {
        const { error } = await supabase
          .from('books')
          .update(bookData)
          .eq('id', selectedBook.id);

        if (error) throw error;

        toast({
          title: 'Livro atualizado! 📝',
          description: 'As alterações foram salvas',
        });
      } else {
        const insertData = { 
          ...bookData, 
          user_id: user!.id,
          title: bookData.title!
        };
        
        const { error } = await supabase
          .from('books')
          .insert([insertData]);

        if (error) throw error;

        toast({
          title: 'Livro adicionado! 📚',
          description: 'Livro adicionado à sua pilha de não lidos',
        });
      }

      fetchBooks();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar livro',
        description: error.message,
      });
    }
  };

  const handleDeleteBook = async () => {
    if (!bookToDelete) return;

    try {
      const { error } = await supabase
        .from('books')
        .delete()
        .eq('id', bookToDelete);

      if (error) throw error;

      toast({
        title: 'Livro removido! 🗑️',
        description: 'O livro foi removido da sua lista',
      });

      fetchBooks();
      setDeleteDialogOpen(false);
      setBookToDelete(null);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir livro',
        description: error.message,
      });
    }
  };

  const handlePickBook = () => {
    const unreadBooks = books.filter((b) => b.status === 'unread');
    
    if (unreadBooks.length === 0) {
      toast({
        title: 'Nenhum livro não lido! 📚',
        description: 'Adicione alguns livros à sua pilha primeiro',
      });
      return;
    }

    setIsAnimating(true);
    const randomIndex = Math.floor(Math.random() * unreadBooks.length);
    const picked = unreadBooks[randomIndex];
    
    setTimeout(() => {
      setPickedBook(picked);
      setIsAnimating(false);
      toast({
        title: 'Livro sorteado! ✨',
        description: `Sua próxima leitura: ${picked.title}`,
      });
    }, 500);
  };

  const filteredBooks = books.filter((book) => {
    if (filter === 'all') return true;
    return book.status === filter;
  });

  const unreadCount = books.filter((b) => b.status === 'unread').length;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-2">
          <Coffee className="h-12 w-12 text-primary mx-auto animate-pulse" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" strokeWidth={1.5} />
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                Cozy Book Picker
              </h1>
              <p className="text-muted-foreground">
                Olá! Vamos escolher sua próxima leitura?
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </header>

        {/* Sorteio Card */}
        <div className="pixel-card bg-card p-6 md:p-8 space-y-6">
          <div className="text-center space-y-4">
            <div className={`${isAnimating ? 'animate-wobble' : ''}`}>
              {pickedBook ? (
                <div className="space-y-3">
                  <Sparkles className="h-8 w-8 text-secondary mx-auto animate-sparkle" />
                  
                  {/* Book Display with Cover */}
                  <div className="flex flex-col md:flex-row gap-6 items-center md:items-start justify-center max-w-2xl mx-auto">
                    {pickedBook.cover_url && (
                      <div className="flex-shrink-0">
                        <img
                          src={pickedBook.cover_url}
                          alt={pickedBook.title}
                          className="w-32 h-48 md:w-40 md:h-60 object-cover rounded-lg border-4 border-border shadow-lg"
                        />
                      </div>
                    )}
                    
                    <div className="flex-1 space-y-3 text-center md:text-left">
                      <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                        {pickedBook.title}
                      </h2>
                      {pickedBook.author && (
                        <p className="text-lg text-muted-foreground">
                          por {pickedBook.author}
                        </p>
                      )}
                      <div className="flex gap-4 justify-center md:justify-start text-sm text-muted-foreground flex-wrap">
                        {pickedBook.genre && <span>📚 {pickedBook.genre}</span>}
                        {pickedBook.pages && <span>📄 {pickedBook.pages}p</span>}
                        {pickedBook.published_year && <span>📅 {pickedBook.published_year}</span>}
                      </div>
                      {pickedBook.notes && (
                        <p className="text-sm text-muted-foreground italic border-l-2 border-primary pl-3 text-left">
                          {pickedBook.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-8">
                  <Coffee className="h-16 w-16 text-primary mx-auto" strokeWidth={1.5} />
                  <p className="text-lg text-muted-foreground">
                    Clique para sortear seu próximo livro!
                  </p>
                  {unreadCount > 0 && (
                    <p className="text-sm text-muted-foreground">
                      Você tem {unreadCount} {unreadCount === 1 ? 'livro' : 'livros'} na pilha
                    </p>
                  )}
                </div>
              )}
            </div>

            <Button
              onClick={handlePickBook}
              className="pixel-button bg-primary hover:bg-primary/90 text-lg px-8 py-6"
              disabled={isAnimating || unreadCount === 0}
            >
              <Sparkles className="h-5 w-5 mr-2" />
              {isAnimating ? 'Sorteando...' : 'Sortear Livro'}
            </Button>
          </div>
        </div>

        {/* Books Management */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-2xl font-bold text-foreground">Seus Livros</h2>
            <Button
              onClick={() => {
                setSelectedBook(null);
                setDialogOpen(true);
              }}
              className="pixel-button bg-secondary hover:bg-secondary/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Livro
            </Button>
          </div>

          <Tabs value={filter} onValueChange={(v: any) => setFilter(v)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">
                Todos ({books.length})
              </TabsTrigger>
              <TabsTrigger value="unread">
                Não Lidos ({unreadCount})
              </TabsTrigger>
              <TabsTrigger value="reading">
                Lendo ({books.filter((b) => b.status === 'reading').length})
              </TabsTrigger>
              <TabsTrigger value="finished">
                Concluídos ({books.filter((b) => b.status === 'finished').length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="mt-6">
              {filteredBooks.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <BookOpen className="h-12 w-12 text-muted-foreground mx-auto" />
                  <p className="text-muted-foreground">
                    {filter === 'all'
                      ? 'Você ainda não adicionou nenhum livro.'
                      : `Nenhum livro com status "${
                          filter === 'unread'
                            ? 'Não Lido'
                            : filter === 'reading'
                            ? 'Lendo'
                            : 'Concluído'
                        }".`}
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedBook(null);
                      setDialogOpen(true);
                    }}
                  >
                    Adicionar primeiro livro
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onEdit={(book) => {
                        setSelectedBook(book);
                        setDialogOpen(true);
                      }}
                      onDelete={(id) => {
                        setBookToDelete(id);
                        setDeleteDialogOpen(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <BookFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        book={selectedBook}
        onSave={handleSaveBook}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="pixel-card bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O livro será removido permanentemente da sua lista.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBook}
              className="bg-destructive hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Dashboard;
