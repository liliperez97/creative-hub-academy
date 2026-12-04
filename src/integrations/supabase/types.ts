export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      course_sections: {
        Row: {
          course_id: string;
          id: string;
          position: number;
          title: string;
        };
        Insert: {
          course_id: string;
          id: string;
          position?: number;
          title: string;
        };
        Update: {
          course_id?: string;
          id?: string;
          position?: number;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      courses: {
        Row: {
          category: string;
          data: Json;
          id: string;
          price: number;
          slug: string;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          category: string;
          data?: Json;
          id: string;
          price: number;
          slug: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          data?: Json;
          id?: string;
          price?: number;
          slug?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      enrollments: {
        Row: {
          amount_paid: number | null;
          confirmation_email_sent_at: string | null;
          course_id: string;
          discount_amount: number | null;
          discount_code: string | null;
          id: string;
          last_accessed_at: string | null;
          manual_grant: boolean;
          payment_status: string;
          purchased_at: string;
          reminder_sent_at: string | null;
          revoked: boolean;
          stripe_session_id: string | null;
          user_id: string;
        };
        Insert: {
          amount_paid?: number | null;
          confirmation_email_sent_at?: string | null;
          course_id: string;
          discount_amount?: number | null;
          discount_code?: string | null;
          id?: string;
          last_accessed_at?: string | null;
          manual_grant?: boolean;
          payment_status?: string;
          purchased_at?: string;
          reminder_sent_at?: string | null;
          revoked?: boolean;
          stripe_session_id?: string | null;
          user_id: string;
        };
        Update: {
          amount_paid?: number | null;
          confirmation_email_sent_at?: string | null;
          course_id?: string;
          discount_amount?: number | null;
          discount_code?: string | null;
          id?: string;
          last_accessed_at?: string | null;
          manual_grant?: boolean;
          payment_status?: string;
          purchased_at?: string;
          reminder_sent_at?: string | null;
          revoked?: boolean;
          stripe_session_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_materials: {
        Row: {
          body: string;
          course_id: string;
          file_kind: string | null;
          file_name: string | null;
          file_path: string | null;
          lesson_id: string;
          updated_at: string;
        };
        Insert: {
          body?: string;
          course_id: string;
          file_kind?: string | null;
          file_name?: string | null;
          file_path?: string | null;
          lesson_id: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          course_id?: string;
          file_kind?: string | null;
          file_name?: string | null;
          file_path?: string | null;
          lesson_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_materials_course_id_lesson_id_fkey";
            columns: ["course_id", "lesson_id"];
            isOneToOne: true;
            referencedRelation: "lessons";
            referencedColumns: ["course_id", "id"];
          },
        ];
      };
      lesson_notes: {
        Row: {
          body: string;
          course_id: string;
          lesson_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          body?: string;
          course_id: string;
          lesson_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          course_id?: string;
          lesson_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_notes_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_notes_lesson_fkey";
            columns: ["course_id", "lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["course_id", "id"];
          },
          {
            foreignKeyName: "lesson_notes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_progress: {
        Row: {
          completed_at: string;
          course_id: string;
          lesson_id: string;
          user_id: string;
        };
        Insert: {
          completed_at?: string;
          course_id: string;
          lesson_id: string;
          user_id: string;
        };
        Update: {
          completed_at?: string;
          course_id?: string;
          lesson_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_lesson_fkey";
            columns: ["course_id", "lesson_id"];
            isOneToOne: false;
            referencedRelation: "lessons";
            referencedColumns: ["course_id", "id"];
          },
          {
            foreignKeyName: "lesson_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          course_id: string;
          duration: string;
          id: string;
          position: number;
          section_id: string;
          title: string;
          type: string;
        };
        Insert: {
          course_id: string;
          duration?: string;
          id: string;
          position?: number;
          section_id: string;
          title: string;
          type: string;
        };
        Update: {
          course_id?: string;
          duration?: string;
          id?: string;
          position?: number;
          section_id?: string;
          title?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_section_id_fkey";
            columns: ["course_id", "section_id"];
            isOneToOne: false;
            referencedRelation: "course_sections";
            referencedColumns: ["course_id", "id"];
          },
        ];
      };
      profiles: {
        Row: {
          bio: string;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          name: string;
          welcome_email_sent_at: string | null;
        };
        Insert: {
          bio?: string;
          created_at?: string;
          email?: string;
          full_name?: string;
          id: string;
          name?: string;
          welcome_email_sent_at?: string | null;
        };
        Update: {
          bio?: string;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          name?: string;
          welcome_email_sent_at?: string | null;
        };
        Relationships: [];
      };
      support_replies: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          submission_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          submission_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          submission_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_replies_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "support_submissions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "support_replies_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      support_submissions: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          resolved_at: string | null;
          status: string;
          subject: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          resolved_at?: string | null;
          status?: string;
          subject: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          resolved_at?: string | null;
          status?: string;
          subject?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_submissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          assigned_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_student_profiles: {
        Args: never;
        Returns: {
          bio: string;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          name: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      course_access: { Args: { cid: string }; Returns: boolean };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      touch_course: { Args: { p_course_id: string }; Returns: undefined };
      set_user_role: {
        Args: { _email: string; _role: Database["public"]["Enums"]["app_role"] };
        Returns: string;
      };
    };
    Enums: {
      app_role: "admin" | "alumno";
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
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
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
    Enums: {
      app_role: ["admin", "alumno"],
    },
  },
} as const;
