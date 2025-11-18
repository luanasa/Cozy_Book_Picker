import { Book } from '@/types/book';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pencil, Trash2 } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onEdit: (book: Book) => void;
  onDelete: (id: string) => void;
}

const statusColors = {
  unread: 'bg-primary/20 text-primary border-primary/30',
  reading: 'bg-secondary/20 text-secondary border-secondary/30',
  finished: 'bg-muted text-muted-foreground border-muted-foreground/30',
};

const statusLabels = {
  unread: 'Não Lido',
  reading: 'Lendo',
  finished: 'Concluído',
};

export const BookCard = ({ book, onEdit, onDelete }: BookCardProps) => {
  return (
    <div className="pixel-card bg-card p-4 space-y-3">
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 space-y-1">
          <h3 className="font-bold text-lg text-card-foreground leading-tight">
            {book.title}
          </h3>
          {book.author && (
            <p className="text-sm text-muted-foreground">por {book.author}</p>
          )}
        </div>
        <Badge className={`${statusColors[book.status]} border shrink-0`}>
          {statusLabels[book.status]}
        </Badge>
      </div>

      {(book.genre || book.pages) && (
        <div className="flex gap-3 text-sm text-muted-foreground">
          {book.genre && <span>📚 {book.genre}</span>}
          {book.pages && <span>📄 {book.pages}p</span>}
        </div>
      )}

      {book.notes && (
        <p className="text-sm text-muted-foreground italic border-l-2 border-primary pl-3">
          {book.notes}
        </p>
      )}

      <div className="flex gap-2 pt-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(book)}
          className="flex-1"
        >
          <Pencil className="h-4 w-4 mr-1" />
          Editar
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onDelete(book.id)}
          className="flex-1 hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Excluir
        </Button>
      </div>
    </div>
  );
};
