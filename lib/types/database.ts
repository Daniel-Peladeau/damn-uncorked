// Generated via the Supabase MCP `generate_typescript_types` tool against the
// live schema. Regenerate this file the same way after future schema changes
// rather than hand-editing it — an earlier hand-written version had several
// column names wrong (e.g. `wines.type`/`wine_vintages.vintage` instead of the
// real `wine_type`/`vintage_year`).
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      allowed_users: {
        Row: {
          created_at: string | null
          email: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      grapes: {
        Row: {
          color: Database["public"]["Enums"]["grape_color"]
          created_at: string | null
          description: string | null
          id: string
          name: string
        }
        Insert: {
          color?: Database["public"]["Enums"]["grape_color"]
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: Database["public"]["Enums"]["grape_color"]
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          favorite_wine_type: Database["public"]["Enums"]["wine_type"] | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          favorite_wine_type?: Database["public"]["Enums"]["wine_type"] | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          favorite_wine_type?: Database["public"]["Enums"]["wine_type"] | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          appearance: number | null
          created_at: string | null
          currency: string | null
          finish: number | null
          food_pairing: string | null
          id: string
          nose: number | null
          occasion: string | null
          overall: number | null
          palate: number | null
          price_paid: number | null
          purchase_location: string | null
          tasted_on: string | null
          tasting_notes: string | null
          updated_at: string | null
          user_id: string
          value: number | null
          wine_vintage_id: string
          would_buy_again: boolean | null
        }
        Insert: {
          appearance?: number | null
          created_at?: string | null
          currency?: string | null
          finish?: number | null
          food_pairing?: string | null
          id?: string
          nose?: number | null
          occasion?: string | null
          overall?: number | null
          palate?: number | null
          price_paid?: number | null
          purchase_location?: string | null
          tasted_on?: string | null
          tasting_notes?: string | null
          updated_at?: string | null
          user_id: string
          value?: number | null
          wine_vintage_id: string
          would_buy_again?: boolean | null
        }
        Update: {
          appearance?: number | null
          created_at?: string | null
          currency?: string | null
          finish?: number | null
          food_pairing?: string | null
          id?: string
          nose?: number | null
          occasion?: string | null
          overall?: number | null
          palate?: number | null
          price_paid?: number | null
          purchase_location?: string | null
          tasted_on?: string | null
          tasting_notes?: string | null
          updated_at?: string | null
          user_id?: string
          value?: number | null
          wine_vintage_id?: string
          would_buy_again?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_wine_vintage_id_fkey"
            columns: ["wine_vintage_id"]
            isOneToOne: false
            referencedRelation: "wine_rankings"
            referencedColumns: ["wine_vintage_id"]
          },
          {
            foreignKeyName: "reviews_wine_vintage_id_fkey"
            columns: ["wine_vintage_id"]
            isOneToOne: false
            referencedRelation: "wine_vintages"
            referencedColumns: ["id"]
          },
        ]
      }
      want_to_try: {
        Row: {
          country: string | null
          created_at: string
          created_by: string
          id: string
          note: string | null
          region: string | null
          source: string | null
          vintage: number | null
          wine_name: string
          wine_type: Database["public"]["Enums"]["wine_type"] | null
          winery: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          created_by?: string
          id?: string
          note?: string | null
          region?: string | null
          source?: string | null
          vintage?: number | null
          wine_name: string
          wine_type?: Database["public"]["Enums"]["wine_type"] | null
          winery?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          created_by?: string
          id?: string
          note?: string | null
          region?: string | null
          source?: string | null
          vintage?: number | null
          wine_name?: string
          wine_type?: Database["public"]["Enums"]["wine_type"] | null
          winery?: string | null
        }
        Relationships: []
      }
      wine_grapes: {
        Row: {
          grape_id: string
          id: string
          percentage: number | null
          wine_id: string
        }
        Insert: {
          grape_id: string
          id?: string
          percentage?: number | null
          wine_id: string
        }
        Update: {
          grape_id?: string
          id?: string
          percentage?: number | null
          wine_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wine_grapes_grape_id_fkey"
            columns: ["grape_id"]
            isOneToOne: false
            referencedRelation: "grapes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wine_grapes_wine_id_fkey"
            columns: ["wine_id"]
            isOneToOne: false
            referencedRelation: "wine_rankings"
            referencedColumns: ["wine_id"]
          },
          {
            foreignKeyName: "wine_grapes_wine_id_fkey"
            columns: ["wine_id"]
            isOneToOne: false
            referencedRelation: "wines"
            referencedColumns: ["id"]
          },
        ]
      }
      wine_vintages: {
        Row: {
          abv: number | null
          created_at: string | null
          created_by: string | null
          drink_window_end: number | null
          drink_window_start: number | null
          id: string
          label_image_url: string | null
          price_range: string | null
          vintage_year: number | null
          wine_id: string
        }
        Insert: {
          abv?: number | null
          created_at?: string | null
          created_by?: string | null
          drink_window_end?: number | null
          drink_window_start?: number | null
          id?: string
          label_image_url?: string | null
          price_range?: string | null
          vintage_year?: number | null
          wine_id: string
        }
        Update: {
          abv?: number | null
          created_at?: string | null
          created_by?: string | null
          drink_window_end?: number | null
          drink_window_start?: number | null
          id?: string
          label_image_url?: string | null
          price_range?: string | null
          vintage_year?: number | null
          wine_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wine_vintages_wine_id_fkey"
            columns: ["wine_id"]
            isOneToOne: false
            referencedRelation: "wine_rankings"
            referencedColumns: ["wine_id"]
          },
          {
            foreignKeyName: "wine_vintages_wine_id_fkey"
            columns: ["wine_id"]
            isOneToOne: false
            referencedRelation: "wines"
            referencedColumns: ["id"]
          },
        ]
      }
      wineries: {
        Row: {
          country: string | null
          created_at: string | null
          created_by: string | null
          id: string
          location: unknown
          name: string
          name_normalized: string | null
          notes: string | null
          region: string | null
          website: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          location?: unknown
          name: string
          name_normalized?: string | null
          notes?: string | null
          region?: string | null
          website?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          location?: unknown
          name?: string
          name_normalized?: string | null
          notes?: string | null
          region?: string | null
          website?: string | null
        }
        Relationships: []
      }
      wines: {
        Row: {
          appellation: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          id: string
          lwin: string | null
          name: string
          name_normalized: string | null
          region: string | null
          wine_type: Database["public"]["Enums"]["wine_type"]
          winery_id: string | null
        }
        Insert: {
          appellation?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          lwin?: string | null
          name: string
          name_normalized?: string | null
          region?: string | null
          wine_type?: Database["public"]["Enums"]["wine_type"]
          winery_id?: string | null
        }
        Update: {
          appellation?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          lwin?: string | null
          name?: string
          name_normalized?: string | null
          region?: string | null
          wine_type?: Database["public"]["Enums"]["wine_type"]
          winery_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wines_winery_id_fkey"
            columns: ["winery_id"]
            isOneToOne: false
            referencedRelation: "wineries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wines_winery_id_fkey"
            columns: ["winery_id"]
            isOneToOne: false
            referencedRelation: "winery_locations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      wine_rankings: {
        Row: {
          avg_appearance: number | null
          avg_finish: number | null
          avg_nose: number | null
          avg_overall: number | null
          avg_palate: number | null
          avg_value: number | null
          review_count: number | null
          vintage_year: number | null
          wine_id: string | null
          wine_name: string | null
          wine_type: Database["public"]["Enums"]["wine_type"] | null
          wine_vintage_id: string | null
          winery_name: string | null
        }
        Relationships: []
      }
      winery_locations: {
        Row: {
          id: string | null
          lat: number | null
          lng: number | null
        }
        Insert: {
          id?: string | null
          lat?: never
          lng?: never
        }
        Update: {
          id?: string | null
          lat?: never
          lng?: never
        }
        Relationships: []
      }
    }
    Functions: {
      best_value_wines: {
        Args: { p_currency?: string; p_limit?: number; p_max_price?: number }
        Returns: {
          overall: number
          price_paid: number
          vintage_id: string
          vintage_year: number
          wine_name: string
          wine_type: Database["public"]["Enums"]["wine_type"]
          winery_name: string
        }[]
      }
      f_unaccent: { Args: { "": string }; Returns: string }
      recent_activity: {
        Args: { p_limit?: number }
        Returns: {
          actor_id: string
          edited: boolean
          kind: string
          occurred_at: string
          vintage_id: string
          vintage_year: number
          wine_name: string
          wine_type: Database["public"]["Enums"]["wine_type"]
        }[]
      }
      search_wines: {
        Args: {
          p_buy_again?: boolean
          p_cursor_id?: string
          p_cursor_key?: string
          p_cursor_null?: boolean
          p_limit?: number
          p_query?: string
          p_sort?: string
          p_status?: string
          p_types?: Database["public"]["Enums"]["wine_type"][]
        }
        Returns: {
          appearance: number
          country: string
          created_at: string
          finish: number
          food_pairing: string
          grapes: string[]
          id: string
          match_count: number
          nose: number
          overall: number
          palate: number
          region: string
          reviewed_by_me: boolean
          reviewed_by_partner: boolean
          sort_key: string
          sort_null: boolean
          tasting_notes: string
          value: number
          vintage_year: number
          wine_name: string
          wine_type: Database["public"]["Enums"]["wine_type"]
          winery_name: string
          would_buy_again: boolean
        }[]
      }
      value_spend_by_type: {
        Args: { p_currency?: string }
        Returns: {
          priced_count: number
          total_spent: number
          wine_type: Database["public"]["Enums"]["wine_type"]
        }[]
      }
      waiting_for_my_review: {
        Args: { p_limit?: number }
        Returns: {
          overall: number
          reviewed_at: string
          reviewer_id: string
          vintage_id: string
          vintage_year: number
          wine_name: string
          wine_type: Database["public"]["Enums"]["wine_type"]
          winery_name: string
        }[]
      }
      wine_collection_summary: {
        Args: never
        Returns: {
          buy_again_count: number
          logged_types: Database["public"]["Enums"]["wine_type"][]
          my_avg_overall: number
          total_count: number
        }[]
      }
    }
    Enums: {
      grape_color: "white" | "rosé" | "red" | "other"
      wine_type:
        | "white"
        | "rosé"
        | "sparkling"
        | "red"
        | "dessert"
        | "fortified"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      grape_color: ["white", "rosé", "red", "other"],
      wine_type: ["white", "rosé", "sparkling", "red", "dessert", "fortified"],
    },
  },
} as const
