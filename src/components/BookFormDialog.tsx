import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Book } from '@/types/book';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Search, Loader2 } from 'lucide-react';

interface GoogleBookResult {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    categories?: string[];
    pageCount?: number;
    imageLinks?: {
      thumbnail?: string;
    };
    publishedDate?: string;
    industryIdentifiers?: Array<{
      type: string;
      identifier: string;
    }>;
  };
}

const bookSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório').max(200, 'Título muito longo'),
  author: z.string().max(200, 'Nome muito longo').optional(),
  genre: z.string().max(100, 'Gênero muito longo').optional(),
  pages: z.number().min(1, 'Número de páginas inválido').max(99999, 'Número muito grande').optional(),
  status: z.enum(['unread', 'reading', 'finished']),
  notes: z.string().max(1000, 'Notas muito longas').optional(),
  isbn: z.string().max(20, 'ISBN muito longo').optional(),
  coverUrl: z.string().url('URL inválida').optional().or(z.literal('')),
  publishedYear: z.number().min(1000).max(9999).optional(),
});

interface BookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: Book | null;
  onSave: (book: Partial<Book>) => Promise<void>;
}

export const BookFormDialog = ({ open, onOpenChange, book, onSave }: BookFormDialogProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GoogleBookResult[]>([]);
  const [formData, setFormData] = useState<{
    title: string;
    author: string;
    genre: string;
    pages: string;
    status: 'unread' | 'reading' | 'finished';
    notes: string;
    isbn: string;
    coverUrl: string;
    publishedYear: string;
  }>({
    title: '',
    author: '',
    genre: '',
    pages: '',
    status: 'unread',
    notes: '',
    isbn: '',
    coverUrl: '',
    publishedYear: '',
  });

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title,
        author: book.author || '',
        genre: book.genre || '',
        pages: book.pages?.toString() || '',
        status: book.status,
        notes: book.notes || '',
        isbn: book.isbn || '',
        coverUrl: book.cover_url || '',
        publishedYear: book.published_year?.toString() || '',
      });
    } else {
      setFormData({
        title: '',
        author: '',
        genre: '',
        pages: '',
        status: 'unread',
        notes: '',
        isbn: '',
        coverUrl: '',
        publishedYear: '',
      });
    }
    setSearchQuery('');
    setSearchResults([]);
  }, [book, open]);

  const searchBooks = async () => {
    if (!searchQuery.trim()) {
      toast({
        variant: 'destructive',
        title: 'Digite um título ou ISBN',
        description: 'Informe o que deseja buscar',
      });
      return;
    }

    setSearching(true);
    try {
      const isISBN = /^[\d-]+$/.test(searchQuery.trim());
      const query = isISBN ? `isbn:${searchQuery.trim()}` : searchQuery.trim();
      const response = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`
      );
      
      if (!response.ok) throw new Error('Erro ao buscar livros');
      
      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        toast({
          title: 'Nenhum resultado encontrado 📚',
          description: 'Você pode preencher os dados manualmente.',
        });
        setSearchResults([]);
      } else {
        setSearchResults(data.items);
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Erro na busca',
        description: 'Não foi possível buscar os dados do livro',
      });
    } finally {
      setSearching(false);
    }
  };

  const selectBook = (result: GoogleBookResult) => {
    const info = result.volumeInfo;
    const isbn13 = info.industryIdentifiers?.find(id => id.type === 'ISBN_13')?.identifier;
    const isbn10 = info.industryIdentifiers?.find(id => id.type === 'ISBN_10')?.identifier;
    const year = info.publishedDate ? parseInt(info.publishedDate.substring(0, 4)) : undefined;

    setFormData({
      ...formData,
      title: info.title || '',
      author: info.authors?.[0] || '',
      genre: info.categories?.[0] || '',
      pages: info.pageCount?.toString() || '',
      isbn: isbn13 || isbn10 || '',
      coverUrl: info.imageLinks?.thumbnail?.replace('http:', 'https:') || '',
      publishedYear: year?.toString() || '',
    });

    setSearchResults([]);
    setSearchQuery('');

    toast({
      title: 'Dados preenchidos! 📖',
      description: 'Você pode ajustar os campos antes de salvar',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validated = bookSchema.parse({
        ...formData,
        pages: formData.pages ? parseInt(formData.pages) : undefined,
        publishedYear: formData.publishedYear ? parseInt(formData.publishedYear) : undefined,
        coverUrl: formData.coverUrl || undefined,
      });

      setLoading(true);
      
      // Map camelCase to snake_case for database
      const bookData = {
        title: validated.title,
        author: validated.author,
        genre: validated.genre,
        pages: validated.pages,
        status: validated.status,
        notes: validated.notes,
        isbn: validated.isbn,
        cover_url: validated.coverUrl,
        published_year: validated.publishedYear,
      };
      
      await onSave(bookData);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          variant: 'destructive',
          title: 'Erro de validação',
          description: error.errors[0].message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pixel-card bg-card max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {book ? 'Editar Livro' : 'Adicionar Livro'}
          </DialogTitle>
        </DialogHeader>

        {/* Search Section */}
        <div className="space-y-3 pb-4 border-b border-border">
          <Label htmlFor="search">Buscar livro online</Label>
          <div className="flex gap-2">
            <Input
              id="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Digite o título ou ISBN"
              className="bg-input"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), searchBooks())}
            />
            <Button
              type="button"
              onClick={searchBooks}
              disabled={searching}
              className="pixel-button bg-secondary hover:bg-secondary/90"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              <p className="text-sm text-muted-foreground">Selecione um resultado:</p>
              {searchResults.map((result) => (
                <button
                  key={result.id}
                  type="button"
                  onClick={() => selectBook(result)}
                  className="w-full flex gap-3 p-2 bg-muted/50 hover:bg-muted rounded border border-border text-left transition-colors"
                >
                  {result.volumeInfo.imageLinks?.thumbnail && (
                    <img
                      src={result.volumeInfo.imageLinks.thumbnail}
                      alt=""
                      className="w-12 h-16 object-cover rounded"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{result.volumeInfo.title}</p>
                    {result.volumeInfo.authors && (
                      <p className="text-xs text-muted-foreground truncate">
                        {result.volumeInfo.authors.join(', ')}
                      </p>
                    )}
                    {result.volumeInfo.publishedDate && (
                      <p className="text-xs text-muted-foreground">
                        {result.volumeInfo.publishedDate.substring(0, 4)}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Nome do livro"
              required
              className="bg-input"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="author">Autor</Label>
            <Input
              id="author"
              value={formData.author}
              onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              placeholder="Nome do autor"
              className="bg-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="genre">Gênero</Label>
              <Input
                id="genre"
                value={formData.genre}
                onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                placeholder="Ex: Ficção"
                className="bg-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pages">Páginas</Label>
              <Input
                id="pages"
                type="number"
                value={formData.pages}
                onChange={(e) => setFormData({ ...formData, pages: e.target.value })}
                placeholder="Ex: 320"
                className="bg-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="isbn">ISBN</Label>
              <Input
                id="isbn"
                value={formData.isbn}
                onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                placeholder="ISBN-13 ou ISBN-10"
                className="bg-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="publishedYear">Ano</Label>
              <Input
                id="publishedYear"
                type="number"
                value={formData.publishedYear}
                onChange={(e) => setFormData({ ...formData, publishedYear: e.target.value })}
                placeholder="Ex: 2020"
                className="bg-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="coverUrl">URL da Capa</Label>
            <Input
              id="coverUrl"
              value={formData.coverUrl}
              onChange={(e) => setFormData({ ...formData, coverUrl: e.target.value })}
              placeholder="https://..."
              className="bg-input"
            />
            {formData.coverUrl && (
              <img
                src={formData.coverUrl}
                alt="Preview"
                className="w-20 h-28 object-cover rounded mt-2 border border-border"
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value: any) => setFormData({ ...formData, status: value })}
            >
              <SelectTrigger className="bg-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unread">Não Lido</SelectItem>
                <SelectItem value="reading">Lendo</SelectItem>
                <SelectItem value="finished">Concluído</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Observações sobre o livro..."
              className="bg-input min-h-20"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1 pixel-button bg-primary hover:bg-primary/90"
              disabled={loading}
            >
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
