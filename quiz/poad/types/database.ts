// Types du schéma de la base, générés par poad gen types.
// Ne pas modifier : l'engine de développement le réécrit à chaque changement du schéma.
// Usage : createClient<Database>(url, anonKey)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      parties: {
        Row: {
          id: string;
          code: string;
          quiz_id: string;
          joueurs: number;
          podium: Json;
          terminee_le: string;
        };
        Insert: {
          id?: string;
          code: string;
          quiz_id: string;
          joueurs: number;
          podium: Json;
          terminee_le?: string;
        };
        Update: {
          id?: string;
          code?: string;
          quiz_id?: string;
          joueurs?: number;
          podium?: Json;
          terminee_le?: string;
        };
        Relations: {
          quiz: { kind: 'one'; table: "quiz" };
        };
      };
      questions: {
        Row: {
          id: number;
          quiz_id: string;
          ordre: number;
          texte: string;
          choix: Json;
          bonne: number;
          anecdote: string;
          duree: number;
        };
        Insert: {
          id?: number;
          quiz_id: string;
          ordre: number;
          texte: string;
          choix: Json;
          bonne: number;
          anecdote?: string;
          duree?: number;
        };
        Update: {
          id?: number;
          quiz_id?: string;
          ordre?: number;
          texte?: string;
          choix?: Json;
          bonne?: number;
          anecdote?: string;
          duree?: number;
        };
        Relations: {
          quiz: { kind: 'one'; table: "quiz" };
        };
      };
      quiz: {
        Row: {
          id: string;
          titre: string;
          accroche: string;
          emoji: string;
          theme: string;
          ordre: number;
          questions: number;
        };
        Insert: {
          id: string;
          titre: string;
          accroche: string;
          emoji: string;
          theme: string;
          ordre?: number;
          questions?: number;
        };
        Update: {
          id?: string;
          titre?: string;
          accroche?: string;
          emoji?: string;
          theme?: string;
          ordre?: number;
          questions?: number;
        };
        Relations: {
          parties: { kind: 'many'; table: "parties" };
          questions_by_questions_quiz_id_fkey: { kind: 'many'; table: "questions" };
        };
      };
    };
    Functions: {};
  };
  queries: {
    Tables: {

    };
    Functions: {};
  };
};

export type Tables<T extends keyof Database["public"]['Tables']> = Database["public"]['Tables'][T]['Row'];
