// Types du schéma de la base, générés par poad gen types.
// Ne pas modifier : l'engine de développement le réécrit à chaque changement du schéma.
// Usage : createClient<Database>(url, anonKey)

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      gares: {
        Row: {
          code: string;
          nom: string;
          latitude: number;
          longitude: number;
          trains: number;
          retard: number;
          supprimes: number;
          etat: string;
        };
        Insert: {
          code: string;
          nom: string;
          latitude: number;
          longitude: number;
          trains?: number;
          retard?: number;
          supprimes?: number;
          etat?: string;
        };
        Update: {
          code?: string;
          nom?: string;
          latitude?: number;
          longitude?: number;
          trains?: number;
          retard?: number;
          supprimes?: number;
          etat?: string;
        };
        Relations: {};
      };
      mes_trains: {
        Row: {
          id: string | null;
          numero: string | null;
          categorie: string | null;
          provenance: string | null;
          destination: string | null;
          depart: string | null;
          arrivee: string | null;
          retard: number | null;
          statut: string | null;
        };
        Insert: {
          id?: string | null;
          numero?: string | null;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          depart?: string | null;
          arrivee?: string | null;
          retard?: number | null;
          statut?: string | null;
        };
        Update: {
          id?: string | null;
          numero?: string | null;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          depart?: string | null;
          arrivee?: string | null;
          retard?: number | null;
          statut?: string | null;
        };
        Relations: {};
      };
      passages: {
        Row: {
          trip_id: string;
          stop_id: string;
          ordre: number | null;
          date_depart_trajet: string | null;
          etat_trajet: string | null;
          etat_arret: string | null;
          arrivee: string | null;
          retard_arrivee_s: number | null;
          depart: string | null;
          retard_depart_s: number | null;
          maj_producteur: string | null;
          _updated_at: string;
          id: string;
          gare_code: string | null;
          gare: string | null;
          numero: string | null;
          categorie: string | null;
          provenance: string | null;
          destination: string | null;
          arrivee_prevue: string | null;
          depart_prevu: string | null;
          retard: number;
          statut: string;
        };
        Insert: {
          trip_id: string;
          stop_id: string;
          ordre?: number | null;
          date_depart_trajet?: string | null;
          etat_trajet?: string | null;
          etat_arret?: string | null;
          arrivee?: string | null;
          retard_arrivee_s?: number | null;
          depart?: string | null;
          retard_depart_s?: number | null;
          maj_producteur?: string | null;
          _updated_at?: string;
          id: string;
          gare_code?: string | null;
          gare?: string | null;
          numero?: string | null;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          arrivee_prevue?: string | null;
          depart_prevu?: string | null;
          retard?: number;
          statut?: string;
        };
        Update: {
          trip_id?: string;
          stop_id?: string;
          ordre?: number | null;
          date_depart_trajet?: string | null;
          etat_trajet?: string | null;
          etat_arret?: string | null;
          arrivee?: string | null;
          retard_arrivee_s?: number | null;
          depart?: string | null;
          retard_depart_s?: number | null;
          maj_producteur?: string | null;
          _updated_at?: string;
          id?: string;
          gare_code?: string | null;
          gare?: string | null;
          numero?: string | null;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          arrivee_prevue?: string | null;
          depart_prevu?: string | null;
          retard?: number;
          statut?: string;
        };
        Relations: {};
      };
      suivis: {
        Row: {
          id: string;
          user_id: string;
          numero: string;
          cree_le: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          numero: string;
          cree_le?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          numero?: string;
          cree_le?: string;
        };
        Relations: {};
      };
      trains: {
        Row: {
          trip_id: string;
          numero: string;
          categorie: string | null;
          provenance: string | null;
          destination: string | null;
          depart: string | null;
          arrivee: string | null;
          retard: number;
          statut: string;
        };
        Insert: {
          trip_id: string;
          numero: string;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          depart?: string | null;
          arrivee?: string | null;
          retard?: number;
          statut?: string;
        };
        Update: {
          trip_id?: string;
          numero?: string;
          categorie?: string | null;
          provenance?: string | null;
          destination?: string | null;
          depart?: string | null;
          arrivee?: string | null;
          retard?: number;
          statut?: string;
        };
        Relations: {};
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
