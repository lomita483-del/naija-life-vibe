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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account_identities: {
        Row: {
          auth_email: string
          created_at: string
          display_name: string
          recovery_email: string | null
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          auth_email: string
          created_at?: string
          display_name: string
          recovery_email?: string | null
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          auth_email?: string
          created_at?: string
          display_name?: string
          recovery_email?: string | null
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      admin_action_log: {
        Row: {
          action: string
          actor_role: string
          actor_user_id: string
          created_at: string
          details: Json
          id: string
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          actor_role: string
          actor_user_id: string
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_role?: string
          actor_user_id?: string
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      admin_announcements: {
        Row: {
          active: boolean
          audience: string
          body: string
          created_at: string
          created_by: string
          ends_at: string | null
          id: string
          location_id: string | null
          priority: string
          starts_at: string
          title: string
        }
        Insert: {
          active?: boolean
          audience?: string
          body: string
          created_at?: string
          created_by: string
          ends_at?: string | null
          id?: string
          location_id?: string | null
          priority?: string
          starts_at?: string
          title: string
        }
        Update: {
          active?: boolean
          audience?: string
          body?: string
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          location_id?: string | null
          priority?: string
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_announcements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_businesses: {
        Row: {
          category: string
          created_at: string
          description: string
          employees: Json
          expenses: number
          id: string
          location_id: string | null
          name: string
          open: boolean
          owner_player_id: string | null
          prices: Json
          revenue: number
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          employees?: Json
          expenses?: number
          id?: string
          location_id?: string | null
          name: string
          open?: boolean
          owner_player_id?: string | null
          prices?: Json
          revenue?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          employees?: Json
          expenses?: number
          id?: string
          location_id?: string | null
          name?: string
          open?: boolean
          owner_player_id?: string | null
          prices?: Json
          revenue?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_businesses_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_businesses_owner_player_id_fkey"
            columns: ["owner_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_events: {
        Row: {
          config: Json
          created_at: string
          created_by: string
          description: string
          ends_at: string
          entry_fee: number
          id: string
          location_id: string | null
          name: string
          reward: number
          starts_at: string
          status: string
        }
        Insert: {
          config?: Json
          created_at?: string
          created_by: string
          description?: string
          ends_at: string
          entry_fee?: number
          id?: string
          location_id?: string | null
          name: string
          reward?: number
          starts_at: string
          status?: string
        }
        Update: {
          config?: Json
          created_at?: string
          created_by?: string
          description?: string
          ends_at?: string
          entry_fee?: number
          id?: string
          location_id?: string | null
          name?: string
          reward?: number
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_events_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_jobs: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string
          hourly: boolean
          id: string
          name: string
          requirements: Json
          salary: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          hourly?: boolean
          id?: string
          name: string
          requirements?: Json
          salary?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          hourly?: boolean
          id?: string
          name?: string
          requirements?: Json
          salary?: number
          updated_at?: string
        }
        Relationships: []
      }
      admin_reports: {
        Row: {
          assigned_to: string | null
          category: string
          created_at: string
          description: string
          evidence: Json
          id: string
          reported_player_id: string | null
          reporter_user_id: string
          resolution: string | null
          status: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          category: string
          created_at?: string
          description: string
          evidence?: Json
          id?: string
          reported_player_id?: string | null
          reporter_user_id: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          created_at?: string
          description?: string
          evidence?: Json
          id?: string
          reported_player_id?: string | null
          reporter_user_id?: string
          resolution?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_reports_reported_player_id_fkey"
            columns: ["reported_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_staff_roles: {
        Row: {
          created_at: string
          staff_role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          staff_role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          staff_role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_system_events: {
        Row: {
          created_at: string
          details: Json
          id: string
          message: string
          severity: string
          source: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          message: string
          severity?: string
          source: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          message?: string
          severity?: string
          source?: string
        }
        Relationships: []
      }
      city_npcs: {
        Row: {
          avatar: string | null
          created_at: string
          dialogue: Json
          enabled: boolean
          id: string
          location_id: string
          name: string
          personality: string
          role: string
          schedule: Json
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          dialogue?: Json
          enabled?: boolean
          id?: string
          location_id: string
          name: string
          personality?: string
          role: string
          schedule?: Json
        }
        Update: {
          avatar?: string | null
          created_at?: string
          dialogue?: Json
          enabled?: boolean
          id?: string
          location_id?: string
          name?: string
          personality?: string
          role?: string
          schedule?: Json
        }
        Relationships: [
          {
            foreignKeyName: "city_npcs_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      club_drops: {
        Row: {
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          id: string
          nightlife_action_id: string
          pos_x: number
          pos_y: number
          value: number
        }
        Insert: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          id?: string
          nightlife_action_id: string
          pos_x: number
          pos_y: number
          value: number
        }
        Update: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          id?: string
          nightlife_action_id?: string
          pos_x?: number
          pos_y?: number
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_drops_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_drops_nightlife_action_id_fkey"
            columns: ["nightlife_action_id"]
            isOneToOne: false
            referencedRelation: "nightlife_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      crime_incidents: {
        Row: {
          arrested: boolean
          created_at: string
          crime_type: string
          detected: boolean
          escaped: boolean
          fine_amount: number
          id: string
          jail_minutes: number
          location_id: string | null
          severity: number
          suspect_player_id: string
        }
        Insert: {
          arrested?: boolean
          created_at?: string
          crime_type: string
          detected?: boolean
          escaped?: boolean
          fine_amount?: number
          id?: string
          jail_minutes?: number
          location_id?: string | null
          severity?: number
          suspect_player_id: string
        }
        Update: {
          arrested?: boolean
          created_at?: string
          crime_type?: string
          detected?: boolean
          escaped?: boolean
          fine_amount?: number
          id?: string
          jail_minutes?: number
          location_id?: string | null
          severity?: number
          suspect_player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crime_incidents_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crime_incidents_suspect_player_id_fkey"
            columns: ["suspect_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_transactions: {
        Row: {
          actor_user_id: string | null
          amount: number
          balance_after: number | null
          balance_before: number | null
          created_at: string
          id: string
          kind: string
          metadata: Json
          player_id: string | null
        }
        Insert: {
          actor_user_id?: string | null
          amount: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          id?: string
          kind: string
          metadata?: Json
          player_id?: string | null
        }
        Update: {
          actor_user_id?: string | null
          amount?: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          id?: string
          kind?: string
          metadata?: Json
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "economy_transactions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      efcc_cases: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string
          player_id: string
          status: string
          trigger: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          note: string
          player_id: string
          status?: string
          trigger: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string
          player_id?: string
          status?: string
          trigger?: string
        }
        Relationships: [
          {
            foreignKeyName: "efcc_cases_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      game_settings: {
        Row: {
          category: string
          description: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          category?: string
          description?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          category?: string
          description?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      home_catalog: {
        Row: {
          category: string
          created_at: string
          description: string
          enabled: boolean
          icon: string | null
          id: string
          name: string
          price: number
          room: string
          tier: string
          value_reason: string
        }
        Insert: {
          category: string
          created_at?: string
          description: string
          enabled?: boolean
          icon?: string | null
          id?: string
          name: string
          price: number
          room?: string
          tier: string
          value_reason: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          enabled?: boolean
          icon?: string | null
          id?: string
          name?: string
          price?: number
          room?: string
          tier?: string
          value_reason?: string
        }
        Relationships: []
      }
      home_furniture: {
        Row: {
          created_at: string
          id: string
          item_id: string
          player_home_id: string
          pos_x: number
          pos_y: number
          quantity: number
          rotation: number
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          player_home_id: string
          pos_x?: number
          pos_y?: number
          quantity?: number
          rotation?: number
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          player_home_id?: string
          pos_x?: number
          pos_y?: number
          quantity?: number
          rotation?: number
        }
        Relationships: [
          {
            foreignKeyName: "home_furniture_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "home_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_furniture_player_home_id_fkey"
            columns: ["player_home_id"]
            isOneToOne: false
            referencedRelation: "player_homes"
            referencedColumns: ["id"]
          },
        ]
      }
      houses: {
        Row: {
          capacity: number
          created_at: string
          debtor_starter: boolean
          description: string
          enabled: boolean
          entry_rent: number
          id: string
          location_id: string | null
          map_x: number
          map_y: number
          name: string
          napo_free: boolean
          neighborhood: string
          property_type: string
          slug: string
          weekly_rent: number
          zone: string
        }
        Insert: {
          capacity?: number
          created_at?: string
          debtor_starter?: boolean
          description: string
          enabled?: boolean
          entry_rent?: number
          id?: string
          location_id?: string | null
          map_x?: number
          map_y?: number
          name: string
          napo_free?: boolean
          neighborhood: string
          property_type: string
          slug: string
          weekly_rent?: number
          zone: string
        }
        Update: {
          capacity?: number
          created_at?: string
          debtor_starter?: boolean
          description?: string
          enabled?: boolean
          entry_rent?: number
          id?: string
          location_id?: string | null
          map_x?: number
          map_y?: number
          name?: string
          napo_free?: boolean
          neighborhood?: string
          property_type?: string
          slug?: string
          weekly_rent?: number
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "houses_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          created_at: string
          id: string
          item_id: string
          player_id: string
          quantity: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          player_id: string
          quantity?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          player_id?: string
          quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          image: string | null
          is_active: boolean
          name: string
          price: number
          stackable: boolean
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          id?: string
          image?: string | null
          is_active?: boolean
          name: string
          price?: number
          stackable?: boolean
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          image?: string | null
          is_active?: boolean
          name?: string
          price?: number
          stackable?: boolean
        }
        Relationships: []
      }
      lawyer_services: {
        Row: {
          case_id: string
          created_at: string
          fee: number
          fine_reduction_percent: number
          id: string
          jail_reduction_percent: number
          service_name: string
        }
        Insert: {
          case_id: string
          created_at?: string
          fee: number
          fine_reduction_percent?: number
          id?: string
          jail_reduction_percent?: number
          service_name: string
        }
        Update: {
          case_id?: string
          created_at?: string
          fee?: number
          fine_reduction_percent?: number
          id?: string
          jail_reduction_percent?: number
          service_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_services_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "legal_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_cases: {
        Row: {
          created_at: string
          current_fine: number
          current_jail_minutes: number
          id: string
          incident_id: string | null
          original_fine: number
          original_jail_minutes: number
          player_id: string
          status: string
        }
        Insert: {
          created_at?: string
          current_fine?: number
          current_jail_minutes?: number
          id?: string
          incident_id?: string | null
          original_fine?: number
          original_jail_minutes?: number
          player_id: string
          status?: string
        }
        Update: {
          created_at?: string
          current_fine?: number
          current_jail_minutes?: number
          id?: string
          incident_id?: string | null
          original_fine?: number
          original_jail_minutes?: number
          player_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_cases_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "crime_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_cases_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      life_origins: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          slug: string
          starter_balance: number
          starter_debt: number
          starter_job_hourly: number
          starter_job_name: string | null
          starter_rent_months: number
          starter_rent_value: number
          starter_vehicle_value: number
          weekly_debt_payment: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          name: string
          slug: string
          starter_balance?: number
          starter_debt?: number
          starter_job_hourly?: number
          starter_job_name?: string | null
          starter_rent_months?: number
          starter_rent_value?: number
          starter_vehicle_value?: number
          weekly_debt_payment?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          slug?: string
          starter_balance?: number
          starter_debt?: number
          starter_job_hourly?: number
          starter_job_name?: string | null
          starter_rent_months?: number
          starter_rent_value?: number
          starter_vehicle_value?: number
          weekly_debt_payment?: number
        }
        Relationships: []
      }
      locations: {
        Row: {
          activity_config: Json
          closing_hour: number
          created_at: string
          description: string
          enabled: boolean
          icon: string
          id: string
          map_x: number
          map_y: number
          name: string
          opening_hour: number
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          activity_config?: Json
          closing_hour?: number
          created_at?: string
          description: string
          enabled?: boolean
          icon: string
          id?: string
          map_x: number
          map_y: number
          name: string
          opening_hour?: number
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          activity_config?: Json
          closing_hour?: number
          created_at?: string
          description?: string
          enabled?: boolean
          icon?: string
          id?: string
          map_x?: number
          map_y?: number
          name?: string
          opening_hour?: number
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      nightlife_actions: {
        Row: {
          action_type: string
          amount: number
          caption: string
          created_at: string
          id: string
          location_id: string
          player_id: string
        }
        Insert: {
          action_type: string
          amount?: number
          caption: string
          created_at?: string
          id?: string
          location_id: string
          player_id: string
        }
        Update: {
          action_type?: string
          amount?: number
          caption?: string
          created_at?: string
          id?: string
          location_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nightlife_actions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nightlife_actions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      owned_vehicles: {
        Row: {
          condition: number
          created_at: string
          estimated_value: number
          id: string
          name: string
          player_id: string
        }
        Insert: {
          condition?: number
          created_at?: string
          estimated_value?: number
          id?: string
          name: string
          player_id: string
        }
        Update: {
          condition?: number
          created_at?: string
          estimated_value?: number
          id?: string
          name?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "owned_vehicles_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_homes: {
        Row: {
          created_at: string
          free_reason: string | null
          house_id: string
          id: string
          is_primary: boolean
          player_id: string
          rent_paid_until: string | null
        }
        Insert: {
          created_at?: string
          free_reason?: string | null
          house_id: string
          id?: string
          is_primary?: boolean
          player_id: string
          rent_paid_until?: string | null
        }
        Update: {
          created_at?: string
          free_reason?: string | null
          house_id?: string
          id?: string
          is_primary?: boolean
          player_id?: string
          rent_paid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_homes_house_id_fkey"
            columns: ["house_id"]
            isOneToOne: false
            referencedRelation: "houses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_homes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_life_origins: {
        Row: {
          assigned_at: string
          created_at: string
          debt_balance: number
          next_debt_payment_at: string | null
          origin_id: string
          player_id: string
          rent_expires_at: string | null
        }
        Insert: {
          assigned_at?: string
          created_at?: string
          debt_balance?: number
          next_debt_payment_at?: string | null
          origin_id: string
          player_id: string
          rent_expires_at?: string | null
        }
        Update: {
          assigned_at?: string
          created_at?: string
          debt_balance?: number
          next_debt_payment_at?: string | null
          origin_id?: string
          player_id?: string
          rent_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_life_origins_origin_id_fkey"
            columns: ["origin_id"]
            isOneToOne: false
            referencedRelation: "life_origins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_life_origins_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_phones: {
        Row: {
          battery: number
          created_at: string
          data_balance: number
          model: string
          phone_number: string
          player_id: string
        }
        Insert: {
          battery?: number
          created_at?: string
          data_balance?: number
          model?: string
          phone_number: string
          player_id: string
        }
        Update: {
          battery?: number
          created_at?: string
          data_balance?: number
          model?: string
          phone_number?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_phones_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_presence: {
        Row: {
          last_seen_at: string
          location_id: string | null
          player_id: string
          session_id: string
          updated_at: string
        }
        Insert: {
          last_seen_at?: string
          location_id?: string | null
          player_id: string
          session_id: string
          updated_at?: string
        }
        Update: {
          last_seen_at?: string
          location_id?: string | null
          player_id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_presence_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_presence_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          avatar: string
          background: string
          balance: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          gender: string
          hair_color: string
          hair_style: string
          health: number
          hunger: number
          id: string
          is_banned: boolean
          is_frozen: boolean
          jail_until: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          shirt_color: string
          skin_tone: string
          state_of_origin: string
          status_note: string
          updated_at: string
          user_id: string
          username: string
          wanted_level: number
        }
        Insert: {
          avatar: string
          background?: string
          balance?: number
          created_at?: string
          date_of_birth: string
          display_name: string
          efcc_risk?: number
          energy?: number
          gender: string
          hair_color?: string
          hair_style?: string
          health?: number
          hunger?: number
          id?: string
          is_banned?: boolean
          is_frozen?: boolean
          jail_until?: string | null
          location_id: string
          muted_until?: string | null
          neighborhood?: string
          outfit_style?: string
          shirt_color?: string
          skin_tone?: string
          state_of_origin?: string
          status_note?: string
          updated_at?: string
          user_id: string
          username: string
          wanted_level?: number
        }
        Update: {
          avatar?: string
          background?: string
          balance?: number
          created_at?: string
          date_of_birth?: string
          display_name?: string
          efcc_risk?: number
          energy?: number
          gender?: string
          hair_color?: string
          hair_style?: string
          health?: number
          hunger?: number
          id?: string
          is_banned?: boolean
          is_frozen?: boolean
          jail_until?: string | null
          location_id?: string
          muted_until?: string | null
          neighborhood?: string
          outfit_style?: string
          shirt_color?: string
          skin_tone?: string
          state_of_origin?: string
          status_note?: string
          updated_at?: string
          user_id?: string
          username?: string
          wanted_level?: number
        }
        Relationships: [
          {
            foreignKeyName: "players_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      police_reports: {
        Row: {
          created_at: string
          description: string
          id: string
          incident_id: string | null
          location_id: string | null
          reporter_player_id: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          incident_id?: string | null
          location_id?: string | null
          reporter_player_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          incident_id?: string | null
          location_id?: string | null
          reporter_player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "police_reports_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "crime_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "police_reports_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "police_reports_reporter_player_id_fkey"
            columns: ["reporter_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string
          created_at: string
          date_of_birth: string
          display_name: string
          gender: string
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          avatar: string
          created_at?: string
          date_of_birth: string
          display_name: string
          gender: string
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar?: string
          created_at?: string
          date_of_birth?: string
          display_name?: string
          gender?: string
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_actor_role: { Args: never; Returns: string }
      admin_can: { Args: { _action: string }; Returns: boolean }
      admin_console_snapshot: { Args: never; Returns: Json }
      admin_log: {
        Args: {
          _action: string
          _details?: Json
          _target_id?: string
          _target_type?: string
        }
        Returns: undefined
      }
      admin_mutation: {
        Args: { _action: string; _payload?: Json }
        Returns: Json
      }
      admin_player_detail: { Args: { _player_id: string }; Returns: Json }
      admin_search_players: { Args: { _query?: string }; Returns: Json }
      assert_player_playable: {
        Args: { _player_id: string }
        Returns: undefined
      }
      attempt_crime: { Args: { _crime_type: string }; Returns: Json }
      buy_home_item: {
        Args: { _home_id: string; _item_id: string }
        Returns: Json
      }
      claim_club_drop: { Args: { _drop_id: string }; Returns: Json }
      create_player_character: {
        Args: {
          _avatar: string
          _date_of_birth: string
          _display_name: string
          _gender: string
          _username: string
        }
        Returns: {
          avatar: string
          background: string
          balance: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          gender: string
          hair_color: string
          hair_style: string
          health: number
          hunger: number
          id: string
          is_banned: boolean
          is_frozen: boolean
          jail_until: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          shirt_color: string
          skin_tone: string
          state_of_origin: string
          status_note: string
          updated_at: string
          user_id: string
          username: string
          wanted_level: number
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_starter_home: { Args: never; Returns: undefined }
      get_my_account_identity: { Args: never; Returns: Json }
      get_my_home: { Args: never; Returns: Json }
      get_my_life_identity: { Args: never; Returns: Json }
      get_my_life_status: { Args: never; Returns: Json }
      get_public_game_settings: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hire_city_lawyer: {
        Args: { _case_id: string; _tier: string }
        Returns: Json
      }
      move_home_item: {
        Args: {
          _furniture_id: string
          _pos_x: number
          _pos_y: number
          _rotation?: number
        }
        Returns: boolean
      }
      nightlife_action: { Args: { _action: string }; Returns: Json }
      npc_dialogue: {
        Args: { _action: string; _npc_id: string }
        Returns: Json
      }
      pay_legal_fine: { Args: { _case_id: string }; Returns: boolean }
      pay_weekly_rent: { Args: never; Returns: Json }
      rent_house: { Args: { _house_id: string }; Returns: Json }
      report_crime: {
        Args: { _description: string; _incident_id: string }
        Returns: boolean
      }
      resolve_login_email: { Args: { _username: string }; Returns: string }
      resolve_recovery_email: { Args: { _username: string }; Returns: string }
      submit_player_report: {
        Args: {
          _category: string
          _description: string
          _evidence?: Json
          _reported_player_id: string
        }
        Returns: string
      }
      touch_presence: { Args: { _session_id: string }; Returns: boolean }
      travel_to_location: {
        Args: { _location_id: string }
        Returns: {
          avatar: string
          background: string
          balance: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          gender: string
          hair_color: string
          hair_style: string
          health: number
          hunger: number
          id: string
          is_banned: boolean
          is_frozen: boolean
          jail_until: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          shirt_color: string
          skin_tone: string
          state_of_origin: string
          status_note: string
          updated_at: string
          user_id: string
          username: string
          wanted_level: number
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      travel_with_transport: {
        Args: { _location_id: string; _mode: string; _speed_boost?: boolean }
        Returns: Json
      }
      update_character_style: {
        Args: {
          _hair_color: string
          _hair_style: string
          _outfit_style: string
          _shirt_color: string
          _skin: string
        }
        Returns: {
          avatar: string
          background: string
          balance: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          gender: string
          hair_color: string
          hair_style: string
          health: number
          hunger: number
          id: string
          is_banned: boolean
          is_frozen: boolean
          jail_until: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          shirt_color: string
          skin_tone: string
          state_of_origin: string
          status_note: string
          updated_at: string
          user_id: string
          username: string
          wanted_level: number
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      username_available: { Args: { _username: string }; Returns: boolean }
      verify_recovery_email: {
        Args: { _recovery_email: string; _username: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "player"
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
      app_role: ["admin", "moderator", "player"],
    },
  },
} as const
