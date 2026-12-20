export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string;
          admin_id: string | null;
          after: Json | null;
          before: Json | null;
          created_at: string;
          id: string;
          note: string | null;
          target_id: string | null;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          admin_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          target_id?: string | null;
          target_type: string;
        };
        Update: {
          action?: string;
          admin_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          target_id?: string | null;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      analytics_events: {
        Row: {
          created_at: string;
          creator_id: string;
          day: string;
          event: string;
          id: string;
          viewer_hash: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          day?: string;
          event: string;
          id?: string;
          viewer_hash: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          day?: string;
          event?: string;
          id?: string;
          viewer_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "analytics_events_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          icon: string | null;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          state: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          state: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          state?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_events: {
        Row: {
          channel: string;
          created_at: string;
          creator_id: string;
          id: string;
          plan_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          channel: string;
          created_at?: string;
          creator_id: string;
          id?: string;
          plan_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          channel?: string;
          created_at?: string;
          creator_id?: string;
          id?: string;
          plan_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contact_events_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      creator_categories: {
        Row: {
          category_id: string;
          created_at: string;
          creator_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          creator_id: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          creator_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "creator_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "creator_categories_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      creator_profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          city_id: string | null;
          contact_phone: string | null;
          created_at: string;
          deleted_at: string | null;
          display_name: string;
          has_contact_phone: boolean | null;
          has_whatsapp: boolean | null;
          id: string;
          is_unclaimed: boolean;
          owner_id: string;
          public_url: string | null;
          source_checked_on: string | null;
          source_name: string | null;
          popularity: number;
          published_at: string | null;
          search_vector: unknown;
          slug: string;
          specialties: string[];
          starting_price_inr: number | null;
          status: string;
          updated_at: string;
          whatsapp_phone: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          city_id?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          display_name: string;
          has_contact_phone?: never;
          has_whatsapp?: never;
          id?: string;
          is_unclaimed?: boolean;
          owner_id: string;
          public_url?: string | null;
          source_checked_on?: string | null;
          source_name?: string | null;
          popularity?: number;
          published_at?: string | null;
          search_vector?: unknown;
          slug: string;
          specialties?: string[];
          starting_price_inr?: number | null;
          status?: string;
          updated_at?: string;
          whatsapp_phone?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          city_id?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          display_name?: string;
          has_contact_phone?: never;
          has_whatsapp?: never;
          id?: string;
          is_unclaimed?: boolean;
          owner_id?: string;
          public_url?: string | null;
          source_checked_on?: string | null;
          source_name?: string | null;
          popularity?: number;
          published_at?: string | null;
          search_vector?: unknown;
          slug?: string;
          specialties?: string[];
          starting_price_inr?: number | null;
          status?: string;
          updated_at?: string;
          whatsapp_phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "creator_profiles_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "creator_profiles_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      experience_photos: {
        Row: {
          created_at: string;
          experience_id: string;
          height: number;
          id: string;
          image_path: string;
          sort_order: number;
          thumb_path: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          experience_id: string;
          height: number;
          id?: string;
          image_path: string;
          sort_order?: number;
          thumb_path: string;
          width: number;
        };
        Update: {
          created_at?: string;
          experience_id?: string;
          height?: number;
          id?: string;
          image_path?: string;
          sort_order?: number;
          thumb_path?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "experience_photos_experience_id_fkey";
            columns: ["experience_id"];
            isOneToOne: false;
            referencedRelation: "experiences";
            referencedColumns: ["id"];
          },
        ];
      };
      experiences: {
        Row: {
          author_id: string;
          body: string;
          city_id: string | null;
          consent_at: string;
          created_at: string;
          creator_id: string;
          deleted_at: string | null;
          id: string;
          rating: number | null;
          report_count: number;
          service_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          city_id?: string | null;
          consent_at: string;
          created_at?: string;
          creator_id: string;
          deleted_at?: string | null;
          id?: string;
          rating?: number | null;
          report_count?: number;
          service_id?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          city_id?: string | null;
          consent_at?: string;
          created_at?: string;
          creator_id?: string;
          deleted_at?: string | null;
          id?: string;
          rating?: number | null;
          report_count?: number;
          service_id?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "experiences_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "experiences_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "experiences_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "experiences_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          payload: NonNullable<Json>;
          read_at: string | null;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          payload?: NonNullable<Json>;
          read_at?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      package_options: {
        Row: {
          created_at: string;
          id: string;
          is_default: boolean;
          kind: string;
          label: string;
          package_id: string;
          price_delta_inr: number;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
          kind: string;
          label: string;
          package_id: string;
          price_delta_inr?: number;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
          kind?: string;
          label?: string;
          package_id?: string;
          price_delta_inr?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "package_options_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "packages";
            referencedColumns: ["id"];
          },
        ];
      };
      packages: {
        Row: {
          created_at: string;
          id: string;
          inclusions: string[];
          name: string;
          price_inr: number;
          service_id: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          inclusions?: string[];
          name: string;
          price_inr: number;
          service_id: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          inclusions?: string[];
          name?: string;
          price_inr?: number;
          service_id?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "packages_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      portfolio_items: {
        Row: {
          caption: string | null;
          created_at: string;
          creator_id: string;
          deleted_at: string | null;
          height: number;
          id: string;
          image_path: string;
          sort_order: number;
          status: string;
          thumb_path: string;
          updated_at: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          creator_id: string;
          deleted_at?: string | null;
          height: number;
          id?: string;
          image_path: string;
          sort_order?: number;
          status?: string;
          thumb_path: string;
          updated_at?: string;
          width: number;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          creator_id?: string;
          deleted_at?: string | null;
          height?: number;
          id?: string;
          image_path?: string;
          sort_order?: number;
          status?: string;
          thumb_path?: string;
          updated_at?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "portfolio_items_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          city_id: string | null;
          created_at: string;
          full_name: string | null;
          id: string;
          is_admin: boolean;
          onboarded_at: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          city_id?: string | null;
          created_at?: string;
          full_name?: string | null;
          id: string;
          is_admin?: boolean;
          onboarded_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          city_id?: string | null;
          created_at?: string;
          full_name?: string | null;
          id?: string;
          is_admin?: boolean;
          onboarded_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      rate_limits: {
        Row: {
          hits: number;
          key: string;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          hits?: number;
          key: string;
          window_start: string;
        };
        Update: {
          hits?: number;
          key?: string;
          window_start?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          reason: string;
          reporter_id: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
          target_id: string;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason: string;
          reporter_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id: string;
          target_type: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: string;
          reporter_id?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id?: string;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reserved_slugs: {
        Row: {
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          slug: string;
        };
        Update: {
          slug?: string;
        };
        Relationships: [];
      };
      saved_creators: {
        Row: {
          created_at: string;
          creator_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_creators_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_creators_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_plans: {
        Row: {
          city_id: string | null;
          created_at: string;
          creator_id: string | null;
          estimated_total_inr: number;
          event_date: string | null;
          id: string;
          notes: string | null;
          option_ids: string[];
          package_id: string | null;
          service_id: string | null;
          shared_at: string | null;
          snapshot: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          city_id?: string | null;
          created_at?: string;
          creator_id?: string | null;
          estimated_total_inr?: number;
          event_date?: string | null;
          id?: string;
          notes?: string | null;
          option_ids?: string[];
          package_id?: string | null;
          service_id?: string | null;
          shared_at?: string | null;
          snapshot?: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          city_id?: string | null;
          created_at?: string;
          creator_id?: string | null;
          estimated_total_inr?: number;
          event_date?: string | null;
          id?: string;
          notes?: string | null;
          option_ids?: string[];
          package_id?: string | null;
          service_id?: string | null;
          shared_at?: string | null;
          snapshot?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_plans_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_plans_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_plans_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "packages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_plans_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_plans_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      service_portfolio_items: {
        Row: {
          portfolio_item_id: string;
          service_id: string;
        };
        ComputedFields: never;
        Insert: {
          portfolio_item_id: string;
          service_id: string;
        };
        Update: {
          portfolio_item_id?: string;
          service_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "service_portfolio_items_portfolio_item_id_fkey";
            columns: ["portfolio_item_id"];
            isOneToOne: false;
            referencedRelation: "portfolio_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "service_portfolio_items_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          cover_path: string | null;
          created_at: string;
          creator_id: string;
          deleted_at: string | null;
          description: string | null;
          duration_minutes: number | null;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          starting_price_inr: number;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_path?: string | null;
          created_at?: string;
          creator_id: string;
          deleted_at?: string | null;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          starting_price_inr: number;
          status?: string;
          updated_at?: string;
        };
        Update: {
          cover_path?: string | null;
          created_at?: string;
          creator_id?: string;
          deleted_at?: string | null;
          description?: string | null;
          duration_minutes?: number | null;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          starting_price_inr?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "creator_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_interests: {
        Row: {
          category_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_interests_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_interests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      explore_images: {
        Row: {
          author_name: string | null;
          caption: string | null;
          created_at: string | null;
          creator_id: string | null;
          experience_id: string | null;
          height: number | null;
          id: string | null;
          image_path: string | null;
          kind: string | null;
          sort_order: number | null;
          thumb_path: string | null;
          width: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      admin_list_experiences: {
        Args: { max_items?: number; status_filter?: string };
        Returns: {
          author_name: string;
          created_at: string;
          creator_name: string;
          creator_slug: string;
          id: string;
          photo_count: number;
          report_count: number;
          status: string;
          title: string;
        }[];
      };
      admin_list_reports: {
        Args: { max_items?: number; only_open?: boolean };
        Returns: {
          content_status: string;
          creator_name: string;
          creator_slug: string;
          details: string[];
          first_reported: string;
          last_reported: string;
          link: string;
          reasons: string[];
          report_count: number;
          status: string;
          target_id: string;
          target_type: string;
          thumb_path: string;
          title: string;
        }[];
      };
      admin_list_users: {
        Args: { max_items?: number; page_offset?: number; search?: string };
        Returns: {
          created_at: string;
          creator_id: string;
          creator_name: string;
          creator_slug: string;
          creator_status: string;
          email: string;
          full_name: string;
          id: string;
          is_admin: boolean;
          status: string;
          total_count: number;
        }[];
      };
      admin_remove_experience_photo: {
        Args: { note?: string; target: string };
        Returns: {
          experience_id: string;
          image_path: string;
          thumb_path: string;
        }[];
      };
      admin_resolve_reports: {
        Args: { kind: string; note?: string; outcome: string; target: string };
        Returns: number;
      };
      admin_save_category: {
        Args: {
          icon: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          target?: string;
        };
        Returns: string;
      };
      admin_save_city: {
        Args: {
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          state: string;
          target?: string;
        };
        Returns: string;
      };
      admin_set_account_status: {
        Args: { note?: string; suspend: boolean; target: string };
        Returns: undefined;
      };
      admin_set_creator_status: {
        Args: { note?: string; suspend: boolean; target: string };
        Returns: undefined;
      };
      admin_set_experience_status: {
        Args: { new_status: string; note?: string; target: string };
        Returns: undefined;
      };
      admin_set_portfolio_item_status: {
        Args: { new_status: string; note?: string; target: string };
        Returns: undefined;
      };
      admin_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          accounts: number;
          contact_taps_30d: number;
          creators_draft: number;
          creators_published: number;
          creators_suspended: number;
          experiences_hidden: number;
          experiences_published: number;
          new_accounts_7d: number;
          open_reports: number;
          profile_views_30d: number;
          suspended_accounts: number;
        }[];
      };
      close_reports: { Args: { kind: string; outcome: string; target: string }; Returns: number };
      creator_experience_summary: {
        Args: { target: string };
        Returns: {
          average_rating: number;
          experience_count: number;
          rating_count: number;
        }[];
      };
      creator_is_public: { Args: { target: string }; Returns: boolean };
      creator_publish_gaps: { Args: { target: string }; Returns: string[] };
      creator_search_document: { Args: { target: string }; Returns: unknown };
      creator_stats: {
        Args: { days?: number };
        Returns: {
          average_rating: number;
          call_taps: number;
          daily: Json;
          experiences: number;
          plan_shares: number;
          portfolio_views: number;
          profile_views: number;
          saves: number;
          whatsapp_taps: number;
        }[];
      };
      delete_my_creator_profile: { Args: Record<PropertyKey, never>; Returns: undefined };
      experience_detail: {
        Args: { target: string };
        Returns: {
          author_name: string;
          body: string;
          city_id: string;
          city_name: string;
          created_at: string;
          creator_avatar_path: string;
          creator_id: string;
          creator_name: string;
          creator_slug: string;
          id: string;
          is_mine: boolean;
          photos: Json;
          rating: number;
          service_id: string;
          service_name: string;
          service_slug: string;
          status: string;
          title: string;
          updated_at: string;
        }[];
      };
      experience_is_public: { Args: { target: string }; Returns: boolean };
      explore_feed: {
        Args: { before_created?: string; before_id?: string; category_slug?: string; page_size?: number };
        Returns: {
          caption: string;
          created_at: string;
          creator_name: string;
          creator_slug: string;
          height: number;
          id: string;
          kind: string;
          thumb_path: string;
          width: number;
        }[];
      };
      explore_item: {
        Args: { item_id: string };
        Returns: {
          author_name: string;
          caption: string;
          category_name: string;
          category_slug: string;
          city_name: string;
          created_at: string;
          creator_avatar_path: string;
          creator_name: string;
          creator_slug: string;
          experience_id: string;
          height: number;
          id: string;
          image_path: string;
          kind: string;
          services: Json;
          thumb_path: string;
          width: number;
        }[];
      };
      explore_related: {
        Args: { item_id: string; max_items?: number };
        Returns: {
          caption: string;
          created_at: string;
          creator_name: string;
          creator_slug: string;
          height: number;
          id: string;
          kind: string;
          same_creator: boolean;
          thumb_path: string;
          width: number;
        }[];
      };
      featured_services: {
        Args: { max_items?: number };
        Returns: {
          city_name: string;
          cover_path: string;
          creator_name: string;
          creator_slug: string;
          id: string;
          name: string;
          slug: string;
          starting_price_inr: number;
        }[];
      };
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      list_experiences: {
        Args: { about_creator?: string; page_offset?: number; page_size?: number };
        Returns: {
          author_name: string;
          body: string;
          city_name: string;
          cover_thumb_path: string;
          created_at: string;
          creator_name: string;
          creator_slug: string;
          id: string;
          photo_count: number;
          rating: number;
          service_name: string;
          title: string;
        }[];
      };
      my_creator_contact: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contact_phone: string;
          whatsapp_phone: string;
        }[];
      };
      my_media_files: {
        Args: { with_account?: boolean };
        Returns: {
          folder_id: string;
          path: string;
        }[];
      };
      owns_creator: { Args: { target: string }; Returns: boolean };
      owns_experience: { Args: { target: string }; Returns: boolean };
      owns_service: { Args: { target: string }; Returns: boolean };
      package_service: { Args: { target: string }; Returns: string };
      popular_specialties: {
        Args: { max_items?: number };
        Returns: {
          creators: number;
          specialty: string;
        }[];
      };
      popular_work: {
        Args: { max_items?: number };
        Returns: {
          caption: string;
          creator_name: string;
          creator_slug: string;
          height: number;
          id: string;
          thumb_path: string;
          width: number;
        }[];
      };
      public_author_name: { Args: { full_name: string }; Returns: string };
      rate_limit_hit: {
        Args: { bucket: string; max_hits: number; window_seconds: number };
        Returns: boolean;
      };
      record_creator_view: { Args: { event: string; target: string; viewer: string }; Returns: boolean };
      report_content: {
        Args: { details?: string; reason: string; target_id: string; target_type: string };
        Returns: boolean;
      };
      require_admin: { Args: Record<PropertyKey, never>; Returns: string };
      request_listing_change: {
        Args: { contact: string; kind: string; message?: string; requester_name: string; target: string };
        Returns: undefined;
      };
      reveal_creator_contact: { Args: { channel: string; target: string }; Returns: string };
      same_creator: { Args: { item: string; service: string }; Returns: boolean };
      search_creators: {
        Args: {
          category_slugs?: string[];
          city_slug?: string;
          match_all?: boolean;
          max_price?: number;
          min_price?: number;
          page_offset?: number;
          page_size?: number;
          q?: string;
          sort?: string;
          specialty?: string;
        };
        Returns: {
          avatar_path: string;
          categories: string[];
          city_name: string;
          cover_height: number;
          cover_path: string;
          cover_width: number;
          display_name: string;
          id: string;
          slug: string;
          is_unclaimed: boolean;
          specialties: string[];
          starting_price_inr: number;
          total_count: number;
        }[];
      };
      search_query: { Args: { match_all?: boolean; q: string }; Returns: unknown };
      service_is_public: { Args: { target: string }; Returns: boolean };
      share_plan: { Args: { target: string }; Returns: string };
      write_audit: {
        Args: {
          action: string;
          after: Json;
          before: Json;
          note: string;
          target_id: string;
          target_type: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
