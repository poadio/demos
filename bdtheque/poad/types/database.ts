// Types du schéma de la base, générés par poad gen types (poad data 0.16.1).
// Ne pas modifier : l'engine de développement le réécrit à chaque changement du schéma.
// Usage : createClient<Database>(url, anonKey)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      albums: {
        Row: {
          id: number;
          serie_id: number | null;
          tome: number | null;
          titre: string;
          isbn: string | null;
          parution: string | null;
          pages: number | null;
          prix: number | null;
          resume: string | null;
          couverture: string | null;
          note_moyenne: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          serie_id?: number | null;
          tome?: number | null;
          titre: string;
          isbn?: string | null;
          parution?: string | null;
          pages?: number | null;
          prix?: number | null;
          resume?: string | null;
          couverture?: string | null;
          note_moyenne?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          serie_id?: number | null;
          tome?: number | null;
          titre?: string;
          isbn?: string | null;
          parution?: string | null;
          pages?: number | null;
          prix?: number | null;
          resume?: string | null;
          couverture?: string | null;
          note_moyenne?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relations: {
          serie: { kind: 'one'; table: "series" };
          albums_auteurs: { kind: 'many'; table: "albums_auteurs" };
          exemplaires: { kind: 'many'; table: "exemplaires" };
        };
      };
      albums_auteurs: {
        Row: {
          album_id: number;
          auteur_id: number;
          role: string;
        };
        Insert: {
          album_id: number;
          auteur_id: number;
          role: string;
        };
        Update: {
          album_id?: number;
          auteur_id?: number;
          role?: string;
        };
        Relations: {
          album: { kind: 'one'; table: "albums" };
          auteur: { kind: 'one'; table: "auteurs" };
        };
      };
      app_settings: {
        Row: {
          key: string;
          value: string;
        };
        Insert: {
          key: string;
          value: string;
        };
        Update: {
          key?: string;
          value?: string;
        };
        Relations: {};
      };
      auteurs: {
        Row: {
          id: number;
          nom: string;
          prenom: string | null;
          pseudonyme: string | null;
          nationalite: string | null;
          naissance: string | null;
        };
        Insert: {
          id?: number;
          nom: string;
          prenom?: string | null;
          pseudonyme?: string | null;
          nationalite?: string | null;
          naissance?: string | null;
        };
        Update: {
          id?: number;
          nom?: string;
          prenom?: string | null;
          pseudonyme?: string | null;
          nationalite?: string | null;
          naissance?: string | null;
        };
        Relations: {
          albums_auteurs: { kind: 'many'; table: "albums_auteurs" };
        };
      };
      editeurs: {
        Row: {
          id: number;
          nom: string;
          pays: string;
        };
        Insert: {
          id?: number;
          nom: string;
          pays?: string;
        };
        Update: {
          id?: number;
          nom?: string;
          pays?: string;
        };
        Relations: {
          series: { kind: 'many'; table: "series" };
        };
      };
      exemplaires: {
        Row: {
          id: number;
          owner_id: string;
          album_id: number;
          etat: string;
          lu: boolean;
          note: number | null;
          commentaire: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          owner_id?: string;
          album_id: number;
          etat?: string;
          lu?: boolean;
          note?: number | null;
          commentaire?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          owner_id?: string;
          album_id?: number;
          etat?: string;
          lu?: boolean;
          note?: number | null;
          commentaire?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relations: {
          album: { kind: 'one'; table: "albums" };
        };
      };
      /** Rôles de chaque utilisateur, repris de auth.profil du cadriciel */
      profil: {
        Row: {
          id: number;
          utilisateur_id: number;
          role_id: number | null;
        };
        Insert: {
          id?: number;
          utilisateur_id: number;
          role_id?: number | null;
        };
        Update: {
          id?: number;
          utilisateur_id?: number;
          role_id?: number | null;
        };
        Relations: {
          role: { kind: 'one'; table: "roles" };
          utilisateur: { kind: 'one'; table: "users" };
        };
      };
      /** Rôles applicatifs (ADMIN, GUEST), repris de auth.roles du cadriciel */
      roles: {
        Row: {
          id: number;
          name: string;
        };
        Insert: {
          id?: number;
          name: string;
        };
        Update: {
          id?: number;
          name?: string;
        };
        Relations: {
          profil: { kind: 'many'; table: "profil" };
        };
      };
      series: {
        Row: {
          id: number;
          titre: string;
          genre: string;
          editeur_id: number | null;
          terminee: boolean;
          debut: number | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          titre: string;
          genre: string;
          editeur_id?: number | null;
          terminee?: boolean;
          debut?: number | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          titre?: string;
          genre?: string;
          editeur_id?: number | null;
          terminee?: boolean;
          debut?: number | null;
          created_at?: string;
        };
        Relations: {
          editeur: { kind: 'one'; table: "editeurs" };
          albums: { kind: 'many'; table: "albums" };
        };
      };
      /** Utilisateurs applicatifs, repris de auth.users du cadriciel ; orion_id = auth.users.id */
      users: {
        Row: {
          id: number;
          email: string;
          orion_id: string | null;
          info: Json | null;
        };
        Insert: {
          id?: number;
          email: string;
          orion_id?: string | null;
          info?: Json | null;
        };
        Update: {
          id?: number;
          email?: string;
          orion_id?: string | null;
          info?: Json | null;
        };
        Relations: {
          profil: { kind: 'many'; table: "profil" };
        };
      };
    };
    Functions: {};
  };
  queries: {
    Tables: {

    };
    Functions: {
      /** Recherche d'albums par titre d'album ou de série, avec la série et l'éditeur, les plus récents d'abord */
      recherche_albums: { Args: { q: string; genre?: string; max?: number }; Returns: { id: number | null; titre: string | null; tome: number | null; parution: string | null; serie: string | null; genre: string | null; editeur: string | null }[] };
    };
  };
};

export type Tables<T extends keyof Database["public"]['Tables']> = Database["public"]['Tables'][T]['Row'];
