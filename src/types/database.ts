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
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      agent_profiles: {
        Row: {
          agent_id: string
          dpd_buckets: string[]
          home_lat: number | null
          home_lng: number | null
          home_pincode: string
          max_active_cases: number
          recovery_score: number
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          dpd_buckets?: string[]
          home_lat?: number | null
          home_lng?: number | null
          home_pincode: string
          max_active_cases?: number
          recovery_score?: number
        }
        Update: {
          agent_id?: string
          dpd_buckets?: string[]
          home_lat?: number | null
          home_lng?: number | null
          home_pincode?: string
          max_active_cases?: number
          recovery_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "agent_profiles_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "agent_profiles_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          prev_hash: string | null
          row_hash: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          prev_hash?: string | null
          row_hash?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          prev_hash?: string | null
          row_hash?: string | null
        }
        Relationships: []
      }
      borrower_notes: {
        Row: {
          agent_id: string
          body: string
          case_id: string
          created_at: string
          id: string
          language: string
          recorded_at: string
          sentiment: number | null
          source: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          body: string
          case_id: string
          created_at?: string
          id?: string
          language?: string
          recorded_at?: string
          sentiment?: number | null
          source: string
        }
        Update: {
          agent_id?: string
          body?: string
          case_id?: string
          created_at?: string
          id?: string
          language?: string
          recorded_at?: string
          sentiment?: number | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "borrower_notes_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "borrower_notes_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borrower_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borrower_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borrower_notes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      borrower_pii: {
        Row: {
          address: string | null
          borrower_id: string
          email: string | null
          full_name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          borrower_id: string
          email?: string | null
          full_name: string
          phone: string
        }
        Update: {
          address?: string | null
          borrower_id?: string
          email?: string | null
          full_name?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "borrower_pii_borrower_id_fkey"
            columns: ["borrower_id"]
            isOneToOne: true
            referencedRelation: "borrowers"
            referencedColumns: ["id"]
          },
        ]
      }
      borrowers: {
        Row: {
          city: string
          created_at: string
          external_ref: string | null
          id: string
          masked_name: string
          masked_phone: string
          nudge_consent: boolean
          pincode: string
          preferred_language: string
          state: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          external_ref?: string | null
          id?: string
          masked_name: string
          masked_phone: string
          nudge_consent?: boolean
          pincode: string
          preferred_language?: string
          state: string
        }
        Update: {
          city?: string
          created_at?: string
          external_ref?: string | null
          id?: string
          masked_name?: string
          masked_phone?: string
          nudge_consent?: boolean
          pincode?: string
          preferred_language?: string
          state?: string
        }
        Relationships: []
      }
      branches: {
        Row: {
          city: string
          id: string
          name: string
          pincode: string
          region_id: string
          state: string
        }
        ComputedFields: never
        Insert: {
          city: string
          id?: string
          name: string
          pincode: string
          region_id: string
          state: string
        }
        Update: {
          city?: string
          id?: string
          name?: string
          pincode?: string
          region_id?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          agent_id: string
          called_at: string
          case_id: string
          created_at: string
          duration_s: number
          id: string
          outcome: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          called_at?: string
          case_id: string
          created_at?: string
          duration_s?: number
          id?: string
          outcome: string
        }
        Update: {
          agent_id?: string
          called_at?: string
          case_id?: string
          created_at?: string
          duration_s?: number
          id?: string
          outcome?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "call_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      case_events: {
        Row: {
          actor_id: string | null
          case_id: string
          created_at: string
          event_type: string
          id: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          case_id: string
          created_at?: string
          event_type: string
          id?: string
          payload?: NonNullable<Json>
        }
        Update: {
          actor_id?: string | null
          case_id?: string
          created_at?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          account_id: string
          account_masked: string
          amount_recovered: number
          assigned_agent_id: string | null
          borrower_id: string
          branch_id: string
          channel: Database["public"]["Enums"]["case_channel"]
          contact_attempts: number
          created_at: string
          id: string
          is_default: boolean
          missed_emis: number
          overdue_amount: number
          overdue_since: string
          region_id: string
          risk_band: Database["public"]["Enums"]["risk_band"] | null
          risk_score: number | null
          status: Database["public"]["Enums"]["case_status"]
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          account_masked: string
          amount_recovered?: number
          assigned_agent_id?: string | null
          borrower_id: string
          branch_id: string
          channel?: Database["public"]["Enums"]["case_channel"]
          contact_attempts?: number
          created_at?: string
          id?: string
          is_default?: boolean
          missed_emis?: number
          overdue_amount: number
          overdue_since: string
          region_id: string
          risk_band?: Database["public"]["Enums"]["risk_band"] | null
          risk_score?: number | null
          status?: Database["public"]["Enums"]["case_status"]
          updated_at?: string
          version?: number
        }
        Update: {
          account_id?: string
          account_masked?: string
          amount_recovered?: number
          assigned_agent_id?: string | null
          borrower_id?: string
          branch_id?: string
          channel?: Database["public"]["Enums"]["case_channel"]
          contact_attempts?: number
          created_at?: string
          id?: string
          is_default?: boolean
          missed_emis?: number
          overdue_amount?: number
          overdue_since?: string
          region_id?: string
          risk_band?: Database["public"]["Enums"]["risk_band"] | null
          risk_score?: number | null
          status?: Database["public"]["Enums"]["case_status"]
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "cases_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "loan_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_borrower_id_fkey"
            columns: ["borrower_id"]
            isOneToOne: false
            referencedRelation: "borrowers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      config: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      disputes: {
        Row: {
          case_id: string
          created_at: string
          id: string
          owner_id: string | null
          raised_by: string
          reason: string
          resolution_note: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["dispute_status"]
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          owner_id?: string | null
          raised_by: string
          reason: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          owner_id?: string | null
          raised_by?: string
          reason?: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
        }
        Relationships: [
          {
            foreignKeyName: "disputes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "disputes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_raised_by_fkey"
            columns: ["raised_by"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "disputes_raised_by_fkey"
            columns: ["raised_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_accounts: {
        Row: {
          account_number: string
          borrower_id: string
          branch_id: string
          created_at: string
          emi_amount: number
          id: string
          missed_emis: number
          outstanding_amount: number
          overdue_amount: number
          overdue_since: string
          product: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          borrower_id: string
          branch_id: string
          created_at?: string
          emi_amount: number
          id?: string
          missed_emis?: number
          outstanding_amount: number
          overdue_amount: number
          overdue_since: string
          product: string
          updated_at?: string
        }
        Update: {
          account_number?: string
          borrower_id?: string
          branch_id?: string
          created_at?: string
          emi_amount?: number
          id?: string
          missed_emis?: number
          outstanding_amount?: number
          overdue_amount?: number
          overdue_since?: string
          product?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_accounts_borrower_id_fkey"
            columns: ["borrower_id"]
            isOneToOne: false
            referencedRelation: "borrowers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_accounts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      nudges: {
        Row: {
          attempts: number
          blocked_reason: string | null
          case_id: string
          channel: Database["public"]["Enums"]["nudge_channel"]
          claimed_at: string | null
          created_at: string
          error: string | null
          id: string
          idempotency_key: string | null
          kind: string
          payment_id: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["nudge_status"]
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          blocked_reason?: string | null
          case_id: string
          channel: Database["public"]["Enums"]["nudge_channel"]
          claimed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key?: string | null
          kind?: string
          payment_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["nudge_status"]
        }
        Update: {
          attempts?: number
          blocked_reason?: string | null
          case_id?: string
          channel?: Database["public"]["Enums"]["nudge_channel"]
          claimed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          idempotency_key?: string | null
          kind?: string
          payment_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["nudge_status"]
        }
        Relationships: [
          {
            foreignKeyName: "nudges_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nudges_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          gateway_event_id: string
          payload: NonNullable<Json>
          processed_at: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          gateway_event_id: string
          payload: NonNullable<Json>
          processed_at?: string | null
          received_at?: string
        }
        Update: {
          gateway_event_id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          received_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          case_id: string
          confirmed_at: string | null
          created_at: string
          created_by: string | null
          failure_reason: string | null
          gateway_order_id: string
          gateway_payment_id: string | null
          id: string
          method: string
          receipt_no: string | null
          receipt_url: string | null
          short_url: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          case_id: string
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          failure_reason?: string | null
          gateway_order_id: string
          gateway_payment_id?: string | null
          id?: string
          method: string
          receipt_no?: string | null
          receipt_url?: string | null
          short_url?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount?: number
          case_id?: string
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          failure_reason?: string | null
          gateway_order_id?: string
          gateway_payment_id?: string | null
          id?: string
          method?: string
          receipt_no?: string | null
          receipt_url?: string | null
          short_url?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          branch_id: string | null
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          region_id: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          phone?: string | null
          region_id?: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          region_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      promises_to_pay: {
        Row: {
          case_id: string
          created_at: string
          created_by: string
          id: string
          promised_amount: number
          promised_date: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["ptp_status"]
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          created_by: string
          id?: string
          promised_amount: number
          promised_date: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ptp_status"]
        }
        Update: {
          case_id?: string
          created_at?: string
          created_by?: string
          id?: string
          promised_amount?: number
          promised_date?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ptp_status"]
        }
        Relationships: [
          {
            foreignKeyName: "promises_to_pay_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promises_to_pay_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promises_to_pay_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promises_to_pay_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "promises_to_pay_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          id: string
          name: string
          state: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          state: string
        }
        Update: {
          id?: string
          name?: string
          state?: string
        }
        Relationships: []
      }
      risk_scores: {
        Row: {
          band: Database["public"]["Enums"]["risk_band"]
          case_id: string
          computed_at: string
          id: string
          model_version: string
          reasons: NonNullable<Json>
          score: number
        }
        ComputedFields: never
        Insert: {
          band: Database["public"]["Enums"]["risk_band"]
          case_id: string
          computed_at?: string
          id?: string
          model_version: string
          reasons: NonNullable<Json>
          score: number
        }
        Update: {
          band?: Database["public"]["Enums"]["risk_band"]
          case_id?: string
          computed_at?: string
          id?: string
          model_version?: string
          reasons?: NonNullable<Json>
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "risk_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "risk_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "risk_scores_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      transcriptions: {
        Row: {
          audio_bytes: number
          chars: number | null
          created_at: string
          error_code: string | null
          id: string
          language_detected: string | null
          language_requested: string | null
          provider: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_bytes: number
          chars?: number | null
          created_at?: string
          error_code?: string | null
          id?: string
          language_detected?: string | null
          language_requested?: string | null
          provider: string
          status: string
          user_id: string
        }
        Update: {
          audio_bytes?: number
          chars?: number | null
          created_at?: string
          error_code?: string | null
          id?: string
          language_detected?: string | null
          language_requested?: string | null
          provider?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transcriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "transcriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          accuracy_m: number | null
          agent_id: string
          case_id: string
          checked_in_at: string
          created_at: string
          id: string
          lat: number
          lng: number
          outcome: string | null
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          agent_id: string
          case_id: string
          checked_in_at?: string
          created_at?: string
          id?: string
          lat: number
          lng: number
          outcome?: string | null
        }
        Update: {
          accuracy_m?: number | null
          agent_id?: string
          case_id?: string
          checked_in_at?: string
          created_at?: string
          id?: string
          lat?: number
          lng?: number
          outcome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visits_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "visits_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "case_worklist"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      weight_proposals: {
        Row: {
          created_at: string
          current_weights: NonNullable<Json>
          id: string
          metrics: NonNullable<Json>
          proposed_weights: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["proposal_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_weights: NonNullable<Json>
          id?: string
          metrics: NonNullable<Json>
          proposed_weights: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
        }
        Update: {
          created_at?: string
          current_weights?: NonNullable<Json>
          id?: string
          metrics?: NonNullable<Json>
          proposed_weights?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
        }
        Relationships: [
          {
            foreignKeyName: "weight_proposals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "weight_proposals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      agent_workload: {
        Row: {
          active_cases: number | null
          agent_id: string | null
          branch_id: string | null
          full_name: string | null
          home_pincode: string | null
          max_active_cases: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "profiles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      case_overview: {
        Row: {
          account_masked: string | null
          amount_recovered: number | null
          amount_remaining: number | null
          assigned_agent_id: string | null
          branch_id: string | null
          channel: Database["public"]["Enums"]["case_channel"] | null
          city: string | null
          contact_attempts: number | null
          dpd: number | null
          dpd_bucket: string | null
          id: string | null
          is_default: boolean | null
          masked_name: string | null
          masked_phone: string | null
          missed_emis: number | null
          overdue_amount: number | null
          overdue_since: string | null
          pincode: string | null
          preferred_language: string | null
          region_id: string | null
          risk_band: Database["public"]["Enums"]["risk_band"] | null
          risk_score: number | null
          state: string | null
          status: Database["public"]["Enums"]["case_status"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      case_worklist: {
        Row: {
          account_masked: string | null
          amount_recovered: number | null
          amount_remaining: number | null
          assigned_agent_id: string | null
          branch_id: string | null
          channel: Database["public"]["Enums"]["case_channel"] | null
          city: string | null
          contact_attempts: number | null
          contact_cap: number | null
          contacts_today: number | null
          dpd: number | null
          dpd_bucket: string | null
          id: string | null
          is_default: boolean | null
          last_contact_at: string | null
          masked_name: string | null
          masked_phone: string | null
          missed_emis: number | null
          next_action: string | null
          open_promise_amount: number | null
          open_promise_date: string | null
          overdue_amount: number | null
          overdue_since: string | null
          pincode: string | null
          preferred_language: string | null
          region_id: string | null
          risk_band: Database["public"]["Enums"]["risk_band"] | null
          risk_score: number | null
          state: string | null
          status: Database["public"]["Enums"]["case_status"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "agent_workload"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "cases_assigned_agent_id_fkey"
            columns: ["assigned_agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cases_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      allocate_cases: {
        Args: { p_actor?: string; p_branch_id?: string }
        Returns: Json
      }
      apply_payment_event: {
        Args: { p_event: Json; p_event_id: string }
        Returns: Json
      }
      begin_payment: {
        Args: {
          p_actor: string
          p_amount: number
          p_case_id: string
          p_payment_id: string
        }
        Returns: Json
      }
      begin_system_payment: {
        Args: { p_case_id: string; p_payment_id: string }
        Returns: Json
      }
      can_nudge: {
        Args: {
          p_at?: string
          p_case_id: string
          p_channel: string
          p_kind?: string
        }
        Returns: string
      }
      claim_nudges: {
        Args: { p_at?: string; p_case_ids?: string[]; p_limit?: number }
        Returns: Json
      }
      enqueue_nudge: {
        Args: {
          p_actor?: string
          p_at?: string
          p_case_id: string
          p_channel: string
          p_idempotency_key?: string
          p_kind: string
          p_payment_id?: string
        }
        Returns: Json
      }
      intake_overdue_accounts: {
        Args: { p_actor?: string; p_rows: Json }
        Returns: Json
      }
      mark_nudge: {
        Args: {
          p_detail?: string
          p_id: string
          p_provider_id?: string
          p_status: string
        }
        Returns: undefined
      }
      reassign_case: {
        Args: { p_agent_id: string; p_case_id: string; p_reason: string }
        Returns: undefined
      }
      resolve_dispute: {
        Args: { p_dispute_id: string; p_note: string; p_outcome: string }
        Returns: undefined
      }
      score_cases: {
        Args: { p_actor?: string; p_case_ids?: string[] }
        Returns: Json
      }
      sweep_promises: { Args: { p_actor?: string }; Returns: Json }
      sync_agent_batch: { Args: { p_items: Json }; Returns: Json }
    }
    Enums: {
      case_channel: "unrouted" | "field" | "digital"
      case_status:
        | "new"
        | "assigned"
        | "in_progress"
        | "promise_made"
        | "digital_nudged"
        | "dispute"
        | "escalated"
        | "payment_pending"
        | "paid"
        | "closed"
      dispute_status: "open" | "under_review" | "resolved" | "rejected"
      nudge_channel: "sms" | "whatsapp" | "email"
      nudge_status: "queued" | "sent" | "delivered" | "failed" | "blocked"
      payment_status: "initiated" | "confirmed" | "failed" | "refunded"
      proposal_status: "pending" | "approved" | "rejected"
      ptp_status: "open" | "kept" | "broken"
      risk_band: "low" | "medium" | "high"
      user_role: "agent" | "l2_manager" | "l1_manager" | "executive"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      case_channel: ["unrouted", "field", "digital"],
      case_status: [
        "new",
        "assigned",
        "in_progress",
        "promise_made",
        "digital_nudged",
        "dispute",
        "escalated",
        "payment_pending",
        "paid",
        "closed",
      ],
      dispute_status: ["open", "under_review", "resolved", "rejected"],
      nudge_channel: ["sms", "whatsapp", "email"],
      nudge_status: ["queued", "sent", "delivered", "failed", "blocked"],
      payment_status: ["initiated", "confirmed", "failed", "refunded"],
      proposal_status: ["pending", "approved", "rejected"],
      ptp_status: ["open", "kept", "broken"],
      risk_band: ["low", "medium", "high"],
      user_role: ["agent", "l2_manager", "l1_manager", "executive"],
    },
  },
} as const
