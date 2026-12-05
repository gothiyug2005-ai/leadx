export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      api_usage: {
        Row: {
          cache_hit: boolean;
          created_at: string;
          id: string;
          input_tokens: number | null;
          is_mock: boolean;
          metadata: NonNullable<Json>;
          model: string | null;
          operation: string;
          output_tokens: number | null;
          provider: string;
          units: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cache_hit?: boolean;
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          is_mock?: boolean;
          metadata?: NonNullable<Json>;
          model?: string | null;
          operation: string;
          output_tokens?: number | null;
          provider: string;
          units?: number;
          user_id: string;
        };
        Update: {
          cache_hit?: boolean;
          created_at?: string;
          id?: string;
          input_tokens?: number | null;
          is_mock?: boolean;
          metadata?: NonNullable<Json>;
          model?: string | null;
          operation?: string;
          output_tokens?: number | null;
          provider?: string;
          units?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      campaign_attachments: {
        Row: {
          campaign_id: string;
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_id: string;
          created_at?: string;
          file_name: string;
          id?: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
          user_id: string;
        };
        Update: {
          campaign_id?: string;
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number;
          storage_path?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_attachments_campaign_id_user_id_fkey";
            columns: ["campaign_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      campaigns: {
        Row: {
          ask: string;
          body_html_template: string | null;
          body_template: string | null;
          created_at: string;
          follow_up_1_template: string | null;
          follow_up_2_template: string | null;
          follow_ups_enabled: boolean;
          goal: string;
          id: string;
          name: string;
          status: string;
          subject_template: string | null;
          updated_at: string;
          user_id: string;
          write_mode: string;
        };
        ComputedFields: never;
        Insert: {
          ask: string;
          body_html_template?: string | null;
          body_template?: string | null;
          created_at?: string;
          follow_up_1_template?: string | null;
          follow_up_2_template?: string | null;
          follow_ups_enabled?: boolean;
          goal: string;
          id?: string;
          name: string;
          status?: string;
          subject_template?: string | null;
          updated_at?: string;
          user_id?: string;
          write_mode?: string;
        };
        Update: {
          ask?: string;
          body_html_template?: string | null;
          body_template?: string | null;
          created_at?: string;
          follow_up_1_template?: string | null;
          follow_up_2_template?: string | null;
          follow_ups_enabled?: boolean;
          goal?: string;
          id?: string;
          name?: string;
          status?: string;
          subject_template?: string | null;
          updated_at?: string;
          user_id?: string;
          write_mode?: string;
        };
        Relationships: [];
      };
      contacts: {
        Row: {
          campaign_id: string;
          company: string | null;
          created_at: string;
          custom_fields: NonNullable<Json>;
          do_not_contact: boolean;
          email: string;
          first_name: string | null;
          id: string;
          is_sample: boolean;
          last_name: string | null;
          note: string | null;
          role: string | null;
          source: string;
          status: string;
          status_changed_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_id: string;
          company?: string | null;
          created_at?: string;
          custom_fields?: NonNullable<Json>;
          do_not_contact?: boolean;
          email: string;
          first_name?: string | null;
          id?: string;
          is_sample?: boolean;
          last_name?: string | null;
          note?: string | null;
          role?: string | null;
          source?: string;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          campaign_id?: string;
          company?: string | null;
          created_at?: string;
          custom_fields?: NonNullable<Json>;
          do_not_contact?: boolean;
          email?: string;
          first_name?: string | null;
          id?: string;
          is_sample?: boolean;
          last_name?: string | null;
          note?: string | null;
          role?: string | null;
          source?: string;
          status?: string;
          status_changed_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contacts_campaign_id_user_id_fkey";
            columns: ["campaign_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      email_templates: {
        Row: {
          body_html: string;
          created_at: string;
          follow_up_1: string | null;
          follow_up_2: string | null;
          id: string;
          name: string;
          subject: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body_html: string;
          created_at?: string;
          follow_up_1?: string | null;
          follow_up_2?: string | null;
          id?: string;
          name: string;
          subject: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body_html?: string;
          created_at?: string;
          follow_up_1?: string | null;
          follow_up_2?: string | null;
          id?: string;
          name?: string;
          subject?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      gmail_connections: {
        Row: {
          connected_at: string;
          email: string;
          history_id: string | null;
          last_error: string | null;
          last_sync_at: string | null;
          scopes: string[];
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          connected_at?: string;
          email: string;
          history_id?: string | null;
          last_error?: string | null;
          last_sync_at?: string | null;
          scopes?: string[];
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          connected_at?: string;
          email?: string;
          history_id?: string | null;
          last_error?: string | null;
          last_sync_at?: string | null;
          scopes?: string[];
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      gmail_tokens: {
        Row: {
          access_token_enc: string | null;
          access_token_expires_at: string | null;
          refresh_token_enc: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          access_token_enc?: string | null;
          access_token_expires_at?: string | null;
          refresh_token_enc: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          access_token_enc?: string | null;
          access_token_expires_at?: string | null;
          refresh_token_enc?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gmail_tokens_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "gmail_connections";
            referencedColumns: ["user_id"];
          },
        ];
      };
      imports: {
        Row: {
          campaign_id: string;
          created_at: string;
          file_name: string | null;
          id: string;
          imported: number;
          skipped: NonNullable<Json>;
          total_rows: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_id: string;
          created_at?: string;
          file_name?: string | null;
          id?: string;
          imported?: number;
          skipped?: NonNullable<Json>;
          total_rows?: number;
          user_id?: string;
        };
        Update: {
          campaign_id?: string;
          created_at?: string;
          file_name?: string | null;
          id?: string;
          imported?: number;
          skipped?: NonNullable<Json>;
          total_rows?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "imports_campaign_id_user_id_fkey";
            columns: ["campaign_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      messages: {
        Row: {
          approved_at: string | null;
          body: string;
          body_html: string | null;
          campaign_id: string;
          contact_id: string;
          created_at: string;
          error: string | null;
          gmail_message_id: string | null;
          gmail_thread_id: string | null;
          id: string;
          is_sample: boolean;
          missing_fields: string[];
          model: string | null;
          prompt_id: string | null;
          prompt_version: number | null;
          quality: Json | null;
          rfc_message_id: string | null;
          scheduled_at: string | null;
          sent_at: string | null;
          sequence_id: string | null;
          sequence_step: number;
          status: string;
          subject: string | null;
          type: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          body?: string;
          body_html?: string | null;
          campaign_id: string;
          contact_id: string;
          created_at?: string;
          error?: string | null;
          gmail_message_id?: string | null;
          gmail_thread_id?: string | null;
          id?: string;
          is_sample?: boolean;
          missing_fields?: string[];
          model?: string | null;
          prompt_id?: string | null;
          prompt_version?: number | null;
          quality?: Json | null;
          rfc_message_id?: string | null;
          scheduled_at?: string | null;
          sent_at?: string | null;
          sequence_id?: string | null;
          sequence_step?: number;
          status?: string;
          subject?: string | null;
          type: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          approved_at?: string | null;
          body?: string;
          body_html?: string | null;
          campaign_id?: string;
          contact_id?: string;
          created_at?: string;
          error?: string | null;
          gmail_message_id?: string | null;
          gmail_thread_id?: string | null;
          id?: string;
          is_sample?: boolean;
          missing_fields?: string[];
          model?: string | null;
          prompt_id?: string | null;
          prompt_version?: number | null;
          quality?: Json | null;
          rfc_message_id?: string | null;
          scheduled_at?: string | null;
          sent_at?: string | null;
          sequence_id?: string | null;
          sequence_step?: number;
          status?: string;
          subject?: string | null;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_campaign_id_user_id_fkey";
            columns: ["campaign_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "messages_contact_id_user_id_fkey";
            columns: ["contact_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "messages_sequence_id_user_id_fkey";
            columns: ["sequence_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "sequences";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      profiles: {
        Row: {
          about: string | null;
          avatar_url: string | null;
          created_at: string;
          daily_send_cap: number;
          email: string | null;
          full_name: string | null;
          goal: string | null;
          id: string;
          link: string | null;
          location: string | null;
          offer: string | null;
          onboarding_completed_at: string | null;
          proof_points: string[];
          timezone: string;
          tone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          daily_send_cap?: number;
          email?: string | null;
          full_name?: string | null;
          goal?: string | null;
          id: string;
          link?: string | null;
          location?: string | null;
          offer?: string | null;
          onboarding_completed_at?: string | null;
          proof_points?: string[];
          timezone?: string;
          tone?: string;
          updated_at?: string;
        };
        Update: {
          about?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          daily_send_cap?: number;
          email?: string | null;
          full_name?: string | null;
          goal?: string | null;
          id?: string;
          link?: string | null;
          location?: string | null;
          offer?: string | null;
          onboarding_completed_at?: string | null;
          proof_points?: string[];
          timezone?: string;
          tone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      send_events: {
        Row: {
          contact_id: string | null;
          created_at: string;
          error: string | null;
          id: string;
          kind: string;
          local_day: string;
          message_id: string | null;
          provider: string;
          status: string;
          to_email: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          contact_id?: string | null;
          created_at?: string;
          error?: string | null;
          id?: string;
          kind: string;
          local_day: string;
          message_id?: string | null;
          provider: string;
          status: string;
          to_email: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          contact_id?: string | null;
          created_at?: string;
          error?: string | null;
          id?: string;
          kind?: string;
          local_day?: string;
          message_id?: string | null;
          provider?: string;
          status?: string;
          to_email?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "send_events_contact_id_user_id_fkey";
            columns: ["contact_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "send_events_message_id_user_id_fkey";
            columns: ["message_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      sequences: {
        Row: {
          campaign_id: string;
          contact_id: string;
          created_at: string;
          follow_up_days: number[];
          gmail_thread_id: string | null;
          id: string;
          started_at: string | null;
          status: string;
          stop_reason: string | null;
          stopped_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_id: string;
          contact_id: string;
          created_at?: string;
          follow_up_days?: number[];
          gmail_thread_id?: string | null;
          id?: string;
          started_at?: string | null;
          status?: string;
          stop_reason?: string | null;
          stopped_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          campaign_id?: string;
          contact_id?: string;
          created_at?: string;
          follow_up_days?: number[];
          gmail_thread_id?: string | null;
          id?: string;
          started_at?: string | null;
          status?: string;
          stop_reason?: string | null;
          stopped_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sequences_campaign_id_user_id_fkey";
            columns: ["campaign_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "sequences_contact_id_user_id_fkey";
            columns: ["contact_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      suppressions: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          note: string | null;
          reason: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          note?: string | null;
          reason: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          note?: string | null;
          reason?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      thread_messages: {
        Row: {
          body_text: string | null;
          created_at: string;
          direction: string;
          from_email: string | null;
          from_name: string | null;
          gmail_message_id: string;
          id: string;
          kind: string;
          message_id: string | null;
          sent_at: string;
          snippet: string | null;
          subject: string | null;
          thread_id: string;
          to_email: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body_text?: string | null;
          created_at?: string;
          direction: string;
          from_email?: string | null;
          from_name?: string | null;
          gmail_message_id: string;
          id?: string;
          kind?: string;
          message_id?: string | null;
          sent_at: string;
          snippet?: string | null;
          subject?: string | null;
          thread_id: string;
          to_email?: string | null;
          user_id?: string;
        };
        Update: {
          body_text?: string | null;
          created_at?: string;
          direction?: string;
          from_email?: string | null;
          from_name?: string | null;
          gmail_message_id?: string;
          id?: string;
          kind?: string;
          message_id?: string | null;
          sent_at?: string;
          snippet?: string | null;
          subject?: string | null;
          thread_id?: string;
          to_email?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "thread_messages_message_id_user_id_fkey";
            columns: ["message_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "thread_messages_thread_id_user_id_fkey";
            columns: ["thread_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "threads";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      threads: {
        Row: {
          classification: string | null;
          classification_reason: string | null;
          classified_at: string | null;
          contact_id: string;
          created_at: string;
          gmail_thread_id: string;
          handled_at: string | null;
          id: string;
          is_sample: boolean;
          last_inbound_at: string | null;
          last_message_at: string | null;
          needs_attention: boolean;
          sequence_id: string | null;
          snippet: string | null;
          subject: string | null;
          suggested_reply: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          classification?: string | null;
          classification_reason?: string | null;
          classified_at?: string | null;
          contact_id: string;
          created_at?: string;
          gmail_thread_id: string;
          handled_at?: string | null;
          id?: string;
          is_sample?: boolean;
          last_inbound_at?: string | null;
          last_message_at?: string | null;
          needs_attention?: boolean;
          sequence_id?: string | null;
          snippet?: string | null;
          subject?: string | null;
          suggested_reply?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          classification?: string | null;
          classification_reason?: string | null;
          classified_at?: string | null;
          contact_id?: string;
          created_at?: string;
          gmail_thread_id?: string;
          handled_at?: string | null;
          id?: string;
          is_sample?: boolean;
          last_inbound_at?: string | null;
          last_message_at?: string | null;
          needs_attention?: boolean;
          sequence_id?: string | null;
          snippet?: string | null;
          subject?: string | null;
          suggested_reply?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "threads_contact_id_user_id_fkey";
            columns: ["contact_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "contacts";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "threads_sequence_id_user_id_fkey";
            columns: ["sequence_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "sequences";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_send_slot: {
        Args: {
          p_message_id: string;
          p_now?: string;
          p_provider: string;
          p_reply_to_email?: string;
          p_user_id: string;
        };
        Returns: Json;
      };
      sends_remaining_today: {
        Args: Record<PropertyKey, never>;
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
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
