import { Database } from '@/integrations/supabase/types';

export type Book = Database['public']['Tables']['books']['Row'];
export type BookInsert = Database['public']['Tables']['books']['Insert'];
export type BookUpdate = Database['public']['Tables']['books']['Update'];
export type BookStatus = Database['public']['Enums']['book_status'];
