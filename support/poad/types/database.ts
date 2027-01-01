// Types du schéma de la base, générés par poad gen types.
// Ne pas modifier : l'engine de développement le réécrit à chaque changement du schéma.
// Usage : createClient<Database>(url, anonKey)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      agents: {
        Row: {
          user_id: string;
          nom: string;
        };
        Insert: {
          user_id: string;
          nom: string;
        };
        Update: {
          user_id?: string;
          nom?: string;
        };
        Relations: {};
      };
      articles: {
        Row: {
          id: number;
          titre: string;
          corps: string;
          categorie: string;
        };
        Insert: {
          id?: number;
          titre: string;
          corps: string;
          categorie: string;
        };
        Update: {
          id?: number;
          titre?: string;
          corps?: string;
          categorie?: string;
        };
        Relations: {};
      };
      brouillons: {
        Row: {
          id: string;
          ticket_id: string;
          message_id: string;
          corps: string;
          articles: (string)[];
          origine: string;
          statut: string;
          valide_par: string | null;
          cree_le: string;
        };
        Insert: {
          id?: string;
          ticket_id: string;
          message_id: string;
          corps: string;
          articles?: (string)[];
          origine: string;
          statut?: string;
          valide_par?: string | null;
          cree_le?: string;
        };
        Update: {
          id?: string;
          ticket_id?: string;
          message_id?: string;
          corps?: string;
          articles?: (string)[];
          origine?: string;
          statut?: string;
          valide_par?: string | null;
          cree_le?: string;
        };
        Relations: {
          message: { kind: 'one'; table: "messages" };
          ticket: { kind: 'one'; table: "tickets" };
        };
      };
      messages: {
        Row: {
          id: string;
          rang: number;
          ticket_id: string;
          auteur: string;
          auteur_id: string | null;
          corps: string;
          cree_le: string;
        };
        Insert: {
          id?: string;
          rang?: number;
          ticket_id: string;
          auteur?: string;
          auteur_id?: string | null;
          corps: string;
          cree_le?: string;
        };
        Update: {
          id?: string;
          rang?: number;
          ticket_id?: string;
          auteur?: string;
          auteur_id?: string | null;
          corps?: string;
          cree_le?: string;
        };
        Relations: {
          ticket: { kind: 'one'; table: "tickets" };
          brouillons: { kind: 'many'; table: "brouillons" };
        };
      };
      tickets: {
        Row: {
          id: string;
          numero: number;
          client_id: string;
          sujet: string;
          statut: string;
          categorie: string | null;
          priorite: string | null;
          cree_le: string;
          maj_le: string;
        };
        Insert: {
          id?: string;
          numero?: number;
          client_id?: string;
          sujet: string;
          statut?: string;
          categorie?: string | null;
          priorite?: string | null;
          cree_le?: string;
          maj_le?: string;
        };
        Update: {
          id?: string;
          numero?: number;
          client_id?: string;
          sujet?: string;
          statut?: string;
          categorie?: string | null;
          priorite?: string | null;
          cree_le?: string;
          maj_le?: string;
        };
        Relations: {
          brouillons: { kind: 'many'; table: "brouillons" };
          messages: { kind: 'many'; table: "messages" };
        };
      };
    };
    Functions: {
      deposer_brouillon: { Args: { message: string; corps: string; articles: string[]; origine: string; categorie: string; priorite: string }; Returns: boolean };
      ouvrir_ticket: { Args: { sujet: string; message: string }; Returns: string };
      valider_brouillon: { Args: { brouillon: string; texte: string }; Returns: string };
    };
  };
  queries: {
    Tables: {

    };
    Functions: {};
  };
};

export type Tables<T extends keyof Database["public"]['Tables']> = Database["public"]['Tables'][T]['Row'];
