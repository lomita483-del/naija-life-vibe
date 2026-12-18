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
        ComputedFields: never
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
      achievements: {
        Row: {
          created_at: string
          description: string
          id: string
          reward_cash: number
          reward_title: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id: string
          reward_cash?: number
          reward_title?: string | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          reward_cash?: number
          reward_title?: string | null
          title?: string
        }
        Relationships: []
      }
      active_events: {
        Row: {
          created_at: string
          event_type: string
          expires_at: string
          id: string
          metadata: NonNullable<Json>
          multiplier: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          expires_at: string
          id?: string
          metadata?: NonNullable<Json>
          multiplier?: number
          title: string
        }
        Update: {
          created_at?: string
          event_type?: string
          expires_at?: string
          id?: string
          metadata?: NonNullable<Json>
          multiplier?: number
          title?: string
        }
        Relationships: []
      }
      admin_action_log: {
        Row: {
          action: string
          actor_role: string
          actor_user_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role: string
          actor_user_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_role?: string
          actor_user_id?: string
          created_at?: string
          details?: NonNullable<Json>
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
        ComputedFields: never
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
          employees: NonNullable<Json>
          expenses: number
          id: string
          location_id: string | null
          name: string
          open: boolean
          owner_player_id: string | null
          prices: NonNullable<Json>
          revenue: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string
          employees?: NonNullable<Json>
          expenses?: number
          id?: string
          location_id?: string | null
          name: string
          open?: boolean
          owner_player_id?: string | null
          prices?: NonNullable<Json>
          revenue?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          employees?: NonNullable<Json>
          expenses?: number
          id?: string
          location_id?: string | null
          name?: string
          open?: boolean
          owner_player_id?: string | null
          prices?: NonNullable<Json>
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
          config: NonNullable<Json>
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
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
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
          config?: NonNullable<Json>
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
          requirements: NonNullable<Json>
          salary: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          hourly?: boolean
          id?: string
          name: string
          requirements?: NonNullable<Json>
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
          requirements?: NonNullable<Json>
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
          evidence: NonNullable<Json>
          id: string
          reported_player_id: string | null
          reporter_user_id: string
          resolution: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: string
          created_at?: string
          description: string
          evidence?: NonNullable<Json>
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
          evidence?: NonNullable<Json>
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
        ComputedFields: never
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
          details: NonNullable<Json>
          id: string
          message: string
          severity: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          message: string
          severity?: string
          source: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          message?: string
          severity?: string
          source?: string
        }
        Relationships: []
      }
      admin_wallet: {
        Row: {
          balance: number
          id: number
        }
        ComputedFields: never
        Insert: {
          balance?: number
          id?: number
        }
        Update: {
          balance?: number
          id?: number
        }
        Relationships: []
      }
      admin_wallet_tx: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          meta: Json | null
          who: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          meta?: Json | null
          who?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          meta?: Json | null
          who?: string | null
        }
        Relationships: []
      }
      air_audit: {
        Row: {
          action: string
          at: string
          detail: string | null
          id: number
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          detail?: string | null
          id?: number
          player_id?: string | null
        }
        Update: {
          action?: string
          at?: string
          detail?: string | null
          id?: number
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "air_audit_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      air_boarding_passes: {
        Row: {
          booking_id: string
          code: string
          gate: string
          issued_at: string
          seat: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          code: string
          gate: string
          issued_at?: string
          seat: string
        }
        Update: {
          booking_id?: string
          code?: string
          gate?: string
          issued_at?: string
          seat?: string
        }
        Relationships: [
          {
            foreignKeyName: "air_boarding_passes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "air_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      air_bookings: {
        Row: {
          class: string
          created_at: string
          flight_id: string
          id: string
          player_id: string
          price: number
          ref: string
          seat: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class?: string
          created_at?: string
          flight_id: string
          id?: string
          player_id: string
          price: number
          ref: string
          seat: string
          status?: string
          updated_at?: string
        }
        Update: {
          class?: string
          created_at?: string
          flight_id?: string
          id?: string
          player_id?: string
          price?: number
          ref?: string
          seat?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "air_bookings_flight_id_fkey"
            columns: ["flight_id"]
            isOneToOne: false
            referencedRelation: "air_flights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "air_bookings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      air_checkins: {
        Row: {
          bags: number
          booking_id: string
          checked_in_at: string
          fee: number
          immigration_ok: boolean
          player_id: string
          security_ok: boolean
        }
        ComputedFields: never
        Insert: {
          bags?: number
          booking_id: string
          checked_in_at?: string
          fee?: number
          immigration_ok?: boolean
          player_id: string
          security_ok?: boolean
        }
        Update: {
          bags?: number
          booking_id?: string
          checked_in_at?: string
          fee?: number
          immigration_ok?: boolean
          player_id?: string
          security_ok?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "air_checkins_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "air_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "air_checkins_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      air_destinations: {
        Row: {
          base_price: number
          city: string
          code: string
          country: string
          created_at: string
          duration_min: number
          enabled: boolean
        }
        ComputedFields: never
        Insert: {
          base_price?: number
          city: string
          code: string
          country?: string
          created_at?: string
          duration_min?: number
          enabled?: boolean
        }
        Update: {
          base_price?: number
          city?: string
          code?: string
          country?: string
          created_at?: string
          duration_min?: number
          enabled?: boolean
        }
        Relationships: []
      }
      air_flights: {
        Row: {
          capacity: number
          created_at: string
          created_by: string | null
          delay_min: number
          depart_at: string
          dest_code: string
          flight_no: string
          gate: string
          id: string
          price: number
          status: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          created_by?: string | null
          delay_min?: number
          depart_at: string
          dest_code: string
          flight_no: string
          gate?: string
          id?: string
          price: number
          status?: string
        }
        Update: {
          capacity?: number
          created_at?: string
          created_by?: string | null
          delay_min?: number
          depart_at?: string
          dest_code?: string
          flight_no?: string
          gate?: string
          id?: string
          price?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "air_flights_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "air_flights_dest_code_fkey"
            columns: ["dest_code"]
            isOneToOne: false
            referencedRelation: "air_destinations"
            referencedColumns: ["code"]
          },
        ]
      }
      air_luggage: {
        Row: {
          booking_id: string
          id: string
          status: string
          tag: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          id?: string
          status?: string
          tag: string
          weight_kg: number
        }
        Update: {
          booking_id?: string
          id?: string
          status?: string
          tag?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "air_luggage_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "air_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      air_mission_log: {
        Row: {
          claimed_at: string
          id: string
          mission_code: string
          player_id: string
          reward: number
          shift_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          mission_code: string
          player_id: string
          reward: number
          shift_id: string
          xp: number
        }
        Update: {
          claimed_at?: string
          id?: string
          mission_code?: string
          player_id?: string
          reward?: number
          shift_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "air_mission_log_mission_code_fkey"
            columns: ["mission_code"]
            isOneToOne: false
            referencedRelation: "air_missions"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "air_mission_log_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "air_mission_log_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "air_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      air_missions: {
        Row: {
          code: string
          descr: string
          min_minutes: number
          reward: number
          role: string
          title: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          code: string
          descr: string
          min_minutes?: number
          reward: number
          role: string
          title: string
          xp: number
        }
        Update: {
          code?: string
          descr?: string
          min_minutes?: number
          reward?: number
          role?: string
          title?: string
          xp?: number
        }
        Relationships: []
      }
      air_shifts: {
        Row: {
          ended_at: string | null
          id: string
          minutes: number | null
          pay: number | null
          player_id: string
          role: string
          started_at: string
          xp: number | null
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string
          minutes?: number | null
          pay?: number | null
          player_id: string
          role: string
          started_at?: string
          xp?: number | null
        }
        Update: {
          ended_at?: string | null
          id?: string
          minutes?: number | null
          pay?: number | null
          player_id?: string
          role?: string
          started_at?: string
          xp?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "air_shifts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      air_shop_items: {
        Row: {
          code: string
          hunger: number
          item_id: string | null
          kind: string
          name: string
          price: number
          shop: string
        }
        ComputedFields: never
        Insert: {
          code: string
          hunger?: number
          item_id?: string | null
          kind: string
          name: string
          price: number
          shop: string
        }
        Update: {
          code?: string
          hunger?: number
          item_id?: string | null
          kind?: string
          name?: string
          price?: number
          shop?: string
        }
        Relationships: [
          {
            foreignKeyName: "air_shop_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      app_releases: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          platform: string
          required: boolean
          url: string | null
          version: string
          whats_new: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          platform: string
          required?: boolean
          url?: string | null
          version: string
          whats_new?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          platform?: string
          required?: boolean
          url?: string | null
          version?: string
          whats_new?: string
        }
        Relationships: []
      }
      association_members: {
        Row: {
          association_id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          association_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          association_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "association_members_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "associations"
            referencedColumns: ["id"]
          },
        ]
      }
      associations: {
        Row: {
          created_at: string
          id: string
          leader_id: string
          name: string
          perk_level: number
          vault_balance: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          leader_id: string
          name: string
          perk_level?: number
          vault_balance?: number
        }
        Update: {
          created_at?: string
          id?: string
          leader_id?: string
          name?: string
          perk_level?: number
          vault_balance?: number
        }
        Relationships: []
      }
      auction_holdings: {
        Row: {
          created_at: string
          house_code: string
          id: string
          mode: string
          player_id: string
          rent_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          house_code: string
          id?: string
          mode: string
          player_id: string
          rent_until?: string | null
        }
        Update: {
          created_at?: string
          house_code?: string
          id?: string
          mode?: string
          player_id?: string
          rent_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auction_holdings_house_code_fkey"
            columns: ["house_code"]
            isOneToOne: false
            referencedRelation: "auction_houses"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "auction_holdings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      auction_houses: {
        Row: {
          area: string
          bedrooms: number
          buy_price: number
          code: string
          kind: string
          name: string
          rent_price: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          area: string
          bedrooms: number
          buy_price: number
          code: string
          kind: string
          name: string
          rent_price: number
          sort_order?: number
        }
        Update: {
          area?: string
          bedrooms?: number
          buy_price?: number
          code?: string
          kind?: string
          name?: string
          rent_price?: number
          sort_order?: number
        }
        Relationships: []
      }
      bank_vault: {
        Row: {
          balance: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          player_id: string
        }
        Update: {
          balance?: number
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_vault_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_pass: {
        Row: {
          season_id: string
          tier_unlocked: number
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          season_id: string
          tier_unlocked?: number
          user_id: string
          xp?: number
        }
        Update: {
          season_id?: string
          tier_unlocked?: number
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      billboards: {
        Row: {
          created_at: string
          expires_at: string
          headline: string
          id: string
          image_url: string | null
          location_id: string
          message: string | null
          owner_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          headline: string
          id?: string
          image_url?: string | null
          location_id: string
          message?: string | null
          owner_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          headline?: string
          id?: string
          image_url?: string | null
          location_id?: string
          message?: string | null
          owner_id?: string | null
        }
        Relationships: []
      }
      building_items: {
        Row: {
          building_slug: string
          created_at: string
          id: string
          item_id: string
          rot: number
          x: number
          z: number
        }
        ComputedFields: never
        Insert: {
          building_slug: string
          created_at?: string
          id?: string
          item_id: string
          rot?: number
          x: number
          z: number
        }
        Update: {
          building_slug?: string
          created_at?: string
          id?: string
          item_id?: string
          rot?: number
          x?: number
          z?: number
        }
        Relationships: [
          {
            foreignKeyName: "building_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "furniture_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      car_catalog: {
        Row: {
          enabled: boolean
          file: string
          id: string
          kind: string
          name: string
          price: number
          seats: number
          sort: number
          top_speed: number
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          file: string
          id: string
          kind: string
          name: string
          price: number
          seats?: number
          sort?: number
          top_speed?: number
        }
        Update: {
          enabled?: boolean
          file?: string
          id?: string
          kind?: string
          name?: string
          price?: number
          seats?: number
          sort?: number
          top_speed?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string
          id: string
          location_room: string | null
          message: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location_room?: string | null
          message: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          location_room?: string | null
          message?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      child_catalog: {
        Row: {
          bio: string
          gender: string
          id: string
          name: string
          start_age: number
        }
        ComputedFields: never
        Insert: {
          bio?: string
          gender: string
          id: string
          name: string
          start_age: number
        }
        Update: {
          bio?: string
          gender?: string
          id?: string
          name?: string
          start_age?: number
        }
        Relationships: []
      }
      city_edits: {
        Row: {
          city: string
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          kind: string
        }
        Update: {
          city?: string
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          kind?: string
        }
        Relationships: []
      }
      city_event_joins: {
        Row: {
          day: string
          event: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          event: string
          player_id: string
        }
        Update: {
          day?: string
          event?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_event_joins_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      city_furn_overrides: {
        Row: {
          building: string
          key: string
          rot: number
          updated_at: string
          updated_by: string | null
          x: number
          z: number
        }
        ComputedFields: never
        Insert: {
          building: string
          key: string
          rot?: number
          updated_at?: string
          updated_by?: string | null
          x: number
          z: number
        }
        Update: {
          building?: string
          key?: string
          rot?: number
          updated_at?: string
          updated_by?: string | null
          x?: number
          z?: number
        }
        Relationships: []
      }
      city_npcs: {
        Row: {
          avatar: string | null
          created_at: string
          dialogue: NonNullable<Json>
          enabled: boolean
          gender: string
          id: string
          location_id: string
          name: string
          personality: string
          role: string
          schedule: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          created_at?: string
          dialogue?: NonNullable<Json>
          enabled?: boolean
          gender?: string
          id?: string
          location_id: string
          name: string
          personality?: string
          role: string
          schedule?: NonNullable<Json>
        }
        Update: {
          avatar?: string | null
          created_at?: string
          dialogue?: NonNullable<Json>
          enabled?: boolean
          gender?: string
          id?: string
          location_id?: string
          name?: string
          personality?: string
          role?: string
          schedule?: NonNullable<Json>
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
      city_transport_bookings: {
        Row: {
          created_at: string
          destination_city_id: string
          destination_location_id: string
          eta_minutes: number
          fare: number
          id: string
          mode: string
          origin_city_id: string
          origin_location_id: string
          player_id: string
          request_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_city_id: string
          destination_location_id: string
          eta_minutes: number
          fare: number
          id?: string
          mode: string
          origin_city_id: string
          origin_location_id: string
          player_id: string
          request_id: string
          status?: string
        }
        Update: {
          created_at?: string
          destination_city_id?: string
          destination_location_id?: string
          eta_minutes?: number
          fare?: number
          id?: string
          mode?: string
          origin_city_id?: string
          origin_location_id?: string
          player_id?: string
          request_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_transport_bookings_destination_location_id_fkey"
            columns: ["destination_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_transport_bookings_origin_location_id_fkey"
            columns: ["origin_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_transport_bookings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      civic_elections: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          office: string
          reg_ends: string
          result: string | null
          status: string
          vote_ends: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          office: string
          reg_ends: string
          result?: string | null
          status?: string
          vote_ends: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          office?: string
          reg_ends?: string
          result?: string | null
          status?: string
          vote_ends?: string
        }
        Relationships: [
          {
            foreignKeyName: "civic_elections_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "civic_elections_office_fkey"
            columns: ["office"]
            isOneToOne: false
            referencedRelation: "gov_offices"
            referencedColumns: ["code"]
          },
        ]
      }
      clothing_catalog: {
        Row: {
          enabled: boolean
          gender: string
          id: string
          name: string
          price: number
          slot: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          gender?: string
          id: string
          name: string
          price: number
          slot: string
        }
        Update: {
          enabled?: boolean
          gender?: string
          id?: string
          name?: string
          price?: number
          slot?: string
        }
        Relationships: []
      }
      club_bottles: {
        Row: {
          icon: string
          id: string
          name: string
          price: number
          sort: number
          tier: number
        }
        ComputedFields: never
        Insert: {
          icon: string
          id: string
          name: string
          price: number
          sort?: number
          tier: number
        }
        Update: {
          icon?: string
          id?: string
          name?: string
          price?: number
          sort?: number
          tier?: number
        }
        Relationships: []
      }
      club_cooldown: {
        Row: {
          last_at: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          last_at: string
          player_id: string
        }
        Update: {
          last_at?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_cooldown_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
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
        ComputedFields: never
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
      club_events: {
        Row: {
          amount: number
          club_slug: string
          created_at: string
          ends_at: string
          id: string
          item: string | null
          kind: string
          player_id: string
          player_name: string
          show_at: string
          target_id: string | null
          target_name: string | null
          tier: number
          x: number | null
          z: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          club_slug: string
          created_at?: string
          ends_at: string
          id?: string
          item?: string | null
          kind: string
          player_id: string
          player_name: string
          show_at: string
          target_id?: string | null
          target_name?: string | null
          tier?: number
          x?: number | null
          z?: number | null
        }
        Update: {
          amount?: number
          club_slug?: string
          created_at?: string
          ends_at?: string
          id?: string
          item?: string | null
          kind?: string
          player_id?: string
          player_name?: string
          show_at?: string
          target_id?: string | null
          target_name?: string | null
          tier?: number
          x?: number | null
          z?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "club_events_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      club_now: {
        Row: {
          id: number
          started_at: string
          track_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          started_at?: string
          track_id?: string | null
        }
        Update: {
          id?: number
          started_at?: string
          track_id?: string | null
        }
        Relationships: []
      }
      club_showdown_votes: {
        Row: {
          showdown_id: string
          side: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          showdown_id: string
          side: string
          voter_id: string
        }
        Update: {
          showdown_id?: string
          side?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_showdown_votes_showdown_id_fkey"
            columns: ["showdown_id"]
            isOneToOne: false
            referencedRelation: "club_showdowns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_showdown_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      club_showdowns: {
        Row: {
          challenger_id: string
          challenger_name: string
          club_slug: string
          created_at: string
          ends_at: string | null
          id: string
          opponent_id: string
          opponent_name: string
          started_at: string | null
          status: string
          votes_c: number
          votes_o: number
        }
        ComputedFields: never
        Insert: {
          challenger_id: string
          challenger_name: string
          club_slug: string
          created_at?: string
          ends_at?: string | null
          id?: string
          opponent_id: string
          opponent_name: string
          started_at?: string | null
          status?: string
          votes_c?: number
          votes_o?: number
        }
        Update: {
          challenger_id?: string
          challenger_name?: string
          club_slug?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          opponent_id?: string
          opponent_name?: string
          started_at?: string | null
          status?: string
          votes_c?: number
          votes_o?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_showdowns_challenger_id_fkey"
            columns: ["challenger_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_showdowns_opponent_id_fkey"
            columns: ["opponent_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      club_tracks: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          path: string | null
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          path?: string | null
          title: string
          url: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          path?: string | null
          title?: string
          url?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          created_at: string
          funds: number
          id: string
          industry: string
          last_collect: string
          level: number
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          funds?: number
          id?: string
          industry: string
          last_collect?: string
          level?: number
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          funds?: number
          id?: string
          industry?: string
          last_collect?: string
          level?: number
          name?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      company_members: {
        Row: {
          company_id: string
          joined_at: string
          player_id: string
          role: string
          salary: number
          status: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          joined_at?: string
          player_id: string
          role?: string
          salary?: number
          status?: string
        }
        Update: {
          company_id?: string
          joined_at?: string
          player_id?: string
          role?: string
          salary?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      court_warrants: {
        Row: {
          created_at: string
          id: string
          issued_by: string | null
          reason: string
          served_at: string | null
          served_by: string | null
          status: string
          target: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          issued_by?: string | null
          reason: string
          served_at?: string | null
          served_by?: string | null
          status?: string
          target: string
        }
        Update: {
          created_at?: string
          id?: string
          issued_by?: string | null
          reason?: string
          served_at?: string | null
          served_by?: string | null
          status?: string
          target?: string
        }
        Relationships: [
          {
            foreignKeyName: "court_warrants_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_warrants_served_by_fkey"
            columns: ["served_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "court_warrants_target_fkey"
            columns: ["target"]
            isOneToOne: false
            referencedRelation: "players"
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
        ComputedFields: never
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
      daily_rewards: {
        Row: {
          last_claim: string
          player_id: string
          streak: number
          total_claims: number
        }
        ComputedFields: never
        Insert: {
          last_claim: string
          player_id: string
          streak?: number
          total_claims?: number
        }
        Update: {
          last_claim?: string
          player_id?: string
          streak?: number
          total_claims?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_rewards_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_contacts: {
        Row: {
          contact: string
          created_at: string
          owner: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          owner: string
        }
        Update: {
          contact?: string
          created_at?: string
          owner?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_contacts_contact_fkey"
            columns: ["contact"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_contacts_owner_fkey"
            columns: ["owner"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_msgs: {
        Row: {
          amount: number | null
          body: string
          created_at: string
          id: string
          kind: string
          read_at: string | null
          receiver: string
          reply_to: string | null
          seen_at: string | null
          sender: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          body?: string
          created_at?: string
          id?: string
          kind: string
          read_at?: string | null
          receiver: string
          reply_to?: string | null
          seen_at?: string | null
          sender: string
        }
        Update: {
          amount?: number | null
          body?: string
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          receiver?: string
          reply_to?: string | null
          seen_at?: string | null
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_msgs_receiver_fkey"
            columns: ["receiver"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_msgs_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "dm_msgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dm_msgs_sender_fkey"
            columns: ["sender"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_prefs: {
        Row: {
          player_id: string
          read_receipts: boolean
          share_location: boolean
          show_last_seen: boolean
          show_online: boolean
        }
        ComputedFields: never
        Insert: {
          player_id: string
          read_receipts?: boolean
          share_location?: boolean
          show_last_seen?: boolean
          show_online?: boolean
        }
        Update: {
          player_id?: string
          read_receipts?: boolean
          share_location?: boolean
          show_last_seen?: boolean
          show_online?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "dm_prefs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      dm_sim: {
        Row: {
          number: string
          player_id: string
          registered_at: string
        }
        ComputedFields: never
        Insert: {
          number: string
          player_id: string
          registered_at?: string
        }
        Update: {
          number?: string
          player_id?: string
          registered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dm_sim_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_policy: {
        Row: {
          business_tax: number
          id: number
          income_tax: number
          sales_tax: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          business_tax?: number
          id?: number
          income_tax?: number
          sales_tax?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          business_tax?: number
          id?: number
          income_tax?: number
          sales_tax?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "economy_policy_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_tax_ledger: {
        Row: {
          amount: number
          created_at: string
          id: number
          kind: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: number
          kind: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: number
          kind?: string
        }
        Relationships: []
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
          metadata: NonNullable<Json>
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          amount: number
          balance_after?: number | null
          balance_before?: number | null
          created_at?: string
          id?: string
          kind: string
          metadata?: NonNullable<Json>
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
          metadata?: NonNullable<Json>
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
        ComputedFields: never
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
      election_ballots: {
        Row: {
          candidate_id: string
          created_at: string
          election_id: string
          unit_id: number
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          election_id: string
          unit_id: number
          voter_id: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          election_id?: string
          unit_id?: number
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "election_ballots_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "election_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_ballots_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "civic_elections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_ballots_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      election_candidates: {
        Row: {
          election_id: string
          id: string
          party_id: string | null
          player_id: string
          votes: number
        }
        ComputedFields: never
        Insert: {
          election_id: string
          id?: string
          party_id?: string | null
          player_id: string
          votes?: number
        }
        Update: {
          election_id?: string
          id?: string
          party_id?: string | null
          player_id?: string
          votes?: number
        }
        Relationships: [
          {
            foreignKeyName: "election_candidates_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "civic_elections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_candidates_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_candidates_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      election_reports: {
        Row: {
          body: string
          closed_at: string | null
          created_at: string
          handled_by: string | null
          id: string
          kind: string
          player_id: string
          reward: number
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          kind: string
          player_id: string
          reward?: number
          status?: string
        }
        Update: {
          body?: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          kind?: string
          player_id?: string
          reward?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "election_reports_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "election_reports_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      election_votes: {
        Row: {
          created_at: string
          election_id: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          election_id: string
          voter_id: string
        }
        Update: {
          created_at?: string
          election_id?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "election_votes_election_id_fkey"
            columns: ["election_id"]
            isOneToOne: false
            referencedRelation: "elections"
            referencedColumns: ["id"]
          },
        ]
      }
      elections: {
        Row: {
          candidate_id: string
          created_at: string
          id: string
          office: string
          season_number: number
          votes_count: number
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          id?: string
          office?: string
          season_number: number
          votes_count?: number
        }
        Update: {
          candidate_id?: string
          created_at?: string
          id?: string
          office?: string
          season_number?: number
          votes_count?: number
        }
        Relationships: []
      }
      fac_duty: {
        Row: {
          faction: string
          on_duty: boolean
          player_id: string
          since: string
        }
        ComputedFields: never
        Insert: {
          faction: string
          on_duty?: boolean
          player_id: string
          since?: string
        }
        Update: {
          faction?: string
          on_duty?: boolean
          player_id?: string
          since?: string
        }
        Relationships: [
          {
            foreignKeyName: "fac_duty_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      fac_posts: {
        Row: {
          author: string
          body: string
          created_at: string
          faction: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author: string
          body: string
          created_at?: string
          faction: string
          id?: string
          kind?: string
        }
        Update: {
          author?: string
          body?: string
          created_at?: string
          faction?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "fac_posts_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      furniture_catalog: {
        Row: {
          category: string
          color: string
          enabled: boolean
          icon: string
          id: string
          model_url: string | null
          name: string
          price: number
          shape: string
          size_d: number
          size_h: number
          size_w: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          category: string
          color?: string
          enabled?: boolean
          icon?: string
          id: string
          model_url?: string | null
          name: string
          price: number
          shape?: string
          size_d?: number
          size_h?: number
          size_w?: number
          sort?: number
        }
        Update: {
          category?: string
          color?: string
          enabled?: boolean
          icon?: string
          id?: string
          model_url?: string | null
          name?: string
          price?: number
          shape?: string
          size_d?: number
          size_h?: number
          size_w?: number
          sort?: number
        }
        Relationships: []
      }
      game_plays: {
        Row: {
          game: string
          id: string
          played_at: string
          player_id: string
          reward: number
          score: number
        }
        ComputedFields: never
        Insert: {
          game: string
          id?: string
          played_at?: string
          player_id: string
          reward: number
          score: number
        }
        Update: {
          game?: string
          id?: string
          played_at?: string
          player_id?: string
          reward?: number
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_plays_player_id_fkey"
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
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category?: string
          description?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          category?: string
          description?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      gov_announcements: {
        Row: {
          author: string | null
          author_title: string
          body: string
          created_at: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          author_title: string
          body: string
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          author?: string | null
          author_title?: string
          body?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_announcements_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_applications: {
        Row: {
          created_at: string
          decided_by: string | null
          id: string
          letter: string
          ministry: string
          note: string | null
          player_id: string
          position: string
          ref: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_by?: string | null
          id?: string
          letter?: string
          ministry: string
          note?: string | null
          player_id: string
          position: string
          ref: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_by?: string | null
          id?: string
          letter?: string
          ministry?: string
          note?: string | null
          player_id?: string
          position?: string
          ref?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_applications_ministry_fkey"
            columns: ["ministry"]
            isOneToOne: false
            referencedRelation: "gov_ministries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "gov_applications_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_applications_position_fkey"
            columns: ["position"]
            isOneToOne: false
            referencedRelation: "gov_positions"
            referencedColumns: ["code"]
          },
        ]
      }
      gov_audit: {
        Row: {
          action: string
          actor: string | null
          at: string
          detail: NonNullable<Json>
          id: number
          ref: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          at?: string
          detail?: NonNullable<Json>
          id?: number
          ref?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          at?: string
          detail?: NonNullable<Json>
          id?: number
          ref?: string | null
        }
        Relationships: []
      }
      gov_bids: {
        Row: {
          at: string
          bidder: string
          company: string
          id: string
          note: string | null
          quote: number
          tender: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          bidder: string
          company: string
          id?: string
          note?: string | null
          quote: number
          tender: string
        }
        Update: {
          at?: string
          bidder?: string
          company?: string
          id?: string
          note?: string | null
          quote?: number
          tender?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_bids_bidder_fkey"
            columns: ["bidder"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_bids_tender_fkey"
            columns: ["tender"]
            isOneToOne: false
            referencedRelation: "gov_tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_budget_cycles: {
        Row: {
          created_at: string
          created_by: string | null
          decided_at: string | null
          id: string
          ref: string
          status: string
          submitted_at: string | null
          vacant_assembly: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          ref: string
          status?: string
          submitted_at?: string | null
          vacant_assembly?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          ref?: string
          status?: string
          submitted_at?: string | null
          vacant_assembly?: boolean
        }
        Relationships: []
      }
      gov_budget_lines: {
        Row: {
          cycle: string
          ministry: string
          note: string | null
          requested: number
          requested_by: string | null
          reviewed: number | null
          reviewed_by: string | null
        }
        ComputedFields: never
        Insert: {
          cycle: string
          ministry: string
          note?: string | null
          requested: number
          requested_by?: string | null
          reviewed?: number | null
          reviewed_by?: string | null
        }
        Update: {
          cycle?: string
          ministry?: string
          note?: string | null
          requested?: number
          requested_by?: string | null
          reviewed?: number | null
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gov_budget_lines_cycle_fkey"
            columns: ["cycle"]
            isOneToOne: false
            referencedRelation: "gov_budget_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_budget_lines_ministry_fkey"
            columns: ["ministry"]
            isOneToOne: false
            referencedRelation: "gov_ministries"
            referencedColumns: ["code"]
          },
        ]
      }
      gov_budget_votes: {
        Row: {
          at: string
          cycle: string
          senator: string
          yes: boolean
        }
        ComputedFields: never
        Insert: {
          at?: string
          cycle: string
          senator: string
          yes: boolean
        }
        Update: {
          at?: string
          cycle?: string
          senator?: string
          yes?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "gov_budget_votes_cycle_fkey"
            columns: ["cycle"]
            isOneToOne: false
            referencedRelation: "gov_budget_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_budget_votes_senator_fkey"
            columns: ["senator"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_categories: {
        Row: {
          base_cost: number
          build_min: number
          code: string
          label: string
          ministry: string
          site_kind: string
        }
        ComputedFields: never
        Insert: {
          base_cost: number
          build_min: number
          code: string
          label: string
          ministry: string
          site_kind: string
        }
        Update: {
          base_cost?: number
          build_min?: number
          code?: string
          label?: string
          ministry?: string
          site_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_categories_ministry_fkey"
            columns: ["ministry"]
            isOneToOne: false
            referencedRelation: "gov_ministries"
            referencedColumns: ["code"]
          },
        ]
      }
      gov_companies: {
        Row: {
          at: string
          name: string
          owner: string
          reg_no: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          name: string
          owner: string
          reg_no: string
        }
        Update: {
          at?: string
          name?: string
          owner?: string
          reg_no?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_companies_owner_fkey"
            columns: ["owner"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_desk_activities: {
        Row: {
          activity_code: string
          activity_name: string
          building: string
          court_zone: string | null
          created_at: string
          department: string
          description: string
          desk_code: string
          desk_name: string
          enabled: boolean
          energy_cost: number
          id: string
          office_code: string | null
          skill_reward: number
        }
        ComputedFields: never
        Insert: {
          activity_code: string
          activity_name: string
          building: string
          court_zone?: string | null
          created_at?: string
          department: string
          description?: string
          desk_code: string
          desk_name: string
          enabled?: boolean
          energy_cost?: number
          id?: string
          office_code?: string | null
          skill_reward?: number
        }
        Update: {
          activity_code?: string
          activity_name?: string
          building?: string
          court_zone?: string | null
          created_at?: string
          department?: string
          description?: string
          desk_code?: string
          desk_name?: string
          enabled?: boolean
          energy_cost?: number
          id?: string
          office_code?: string | null
          skill_reward?: number
        }
        Relationships: []
      }
      gov_desk_activity_log: {
        Row: {
          activity_code: string
          activity_id: string
          building: string
          completed_at: string
          desk_code: string
          id: number
          player_id: string
          skill_reward: number
        }
        ComputedFields: never
        Insert: {
          activity_code: string
          activity_id: string
          building: string
          completed_at?: string
          desk_code: string
          id?: never
          player_id: string
          skill_reward?: number
        }
        Update: {
          activity_code?: string
          activity_id?: string
          building?: string
          completed_at?: string
          desk_code?: string
          id?: never
          player_id?: string
          skill_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "gov_desk_activity_log_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "gov_desk_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_desk_activity_log_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_documents: {
        Row: {
          at: string
          body: string
          id: string
          is_public: boolean
          issued_by: string | null
          kind: string
          recipient: string | null
          ref: string
          signature: string
          title: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          body: string
          id?: string
          is_public?: boolean
          issued_by?: string | null
          kind: string
          recipient?: string | null
          ref: string
          signature: string
          title: string
        }
        Update: {
          at?: string
          body?: string
          id?: string
          is_public?: boolean
          issued_by?: string | null
          kind?: string
          recipient?: string | null
          ref?: string
          signature?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_documents_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_documents_recipient_fkey"
            columns: ["recipient"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_emergencies: {
        Row: {
          actions: NonNullable<Json>
          closed_at: string | null
          created_at: string
          declared_by: string | null
          description: string
          fund: number
          id: string
          kind: string
          ref: string
          severity: number
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          actions?: NonNullable<Json>
          closed_at?: string | null
          created_at?: string
          declared_by?: string | null
          description?: string
          fund?: number
          id?: string
          kind: string
          ref: string
          severity: number
          status?: string
          title: string
        }
        Update: {
          actions?: NonNullable<Json>
          closed_at?: string | null
          created_at?: string
          declared_by?: string | null
          description?: string
          fund?: number
          id?: string
          kind?: string
          ref?: string
          severity?: number
          status?: string
          title?: string
        }
        Relationships: []
      }
      gov_employees: {
        Row: {
          attendance: number
          emp_no: string
          hired_at: string
          hired_by: string | null
          last_shift: string | null
          ministry: string | null
          owed: number
          player_id: string
          position: string
          rank: number
          salary: number
          status: string
        }
        ComputedFields: never
        Insert: {
          attendance?: number
          emp_no: string
          hired_at?: string
          hired_by?: string | null
          last_shift?: string | null
          ministry?: string | null
          owed?: number
          player_id: string
          position: string
          rank?: number
          salary?: number
          status?: string
        }
        Update: {
          attendance?: number
          emp_no?: string
          hired_at?: string
          hired_by?: string | null
          last_shift?: string | null
          ministry?: string | null
          owed?: number
          player_id?: string
          position?: string
          rank?: number
          salary?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_employees_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_evaluations: {
        Row: {
          at: string
          evaluator: string | null
          id: number
          ministry: string
          note: string | null
          score: number
        }
        ComputedFields: never
        Insert: {
          at?: string
          evaluator?: string | null
          id?: number
          ministry: string
          note?: string | null
          score: number
        }
        Update: {
          at?: string
          evaluator?: string | null
          id?: number
          ministry?: string
          note?: string | null
          score?: number
        }
        Relationships: []
      }
      gov_event_att: {
        Row: {
          at: string
          event: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          event: string
          player_id: string
        }
        Update: {
          at?: string
          event?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_event_att_event_fkey"
            columns: ["event"]
            isOneToOne: false
            referencedRelation: "gov_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_event_att_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_events: {
        Row: {
          at: string
          host: string | null
          id: string
          kind: string
          note: string | null
          ref: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          at: string
          host?: string | null
          id?: string
          kind: string
          note?: string | null
          ref: string
          status?: string
          title: string
        }
        Update: {
          at?: string
          host?: string | null
          id?: string
          kind?: string
          note?: string | null
          ref?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_events_host_fkey"
            columns: ["host"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_holders: {
        Row: {
          id: string
          office: string
          party_id: string | null
          player_id: string
          since: string
          source: string
          until: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          office: string
          party_id?: string | null
          player_id: string
          since?: string
          source?: string
          until?: string | null
        }
        Update: {
          id?: string
          office?: string
          party_id?: string | null
          player_id?: string
          since?: string
          source?: string
          until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gov_holders_office_fkey"
            columns: ["office"]
            isOneToOne: false
            referencedRelation: "gov_offices"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "gov_holders_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_investigations: {
        Row: {
          case_id: string | null
          closed_note: string | null
          created_at: string
          evidence: NonNullable<Json>
          id: string
          kind: string
          opened_by: string | null
          ref: string
          status: string
          subject: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          case_id?: string | null
          closed_note?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          kind: string
          opened_by?: string | null
          ref: string
          status?: string
          subject: string
          summary: string
        }
        Update: {
          case_id?: string | null
          closed_note?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          kind?: string
          opened_by?: string | null
          ref?: string
          status?: string
          subject?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_investigations_subject_fkey"
            columns: ["subject"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_invoices: {
        Row: {
          amount: number
          id: string
          milestone: number
          paid_at: string | null
          paid_ref: string | null
          penalty: number
          project: string
          ref: string
          status: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          milestone: number
          paid_at?: string | null
          paid_ref?: string | null
          penalty?: number
          project: string
          ref: string
          status?: string
          submitted_at?: string
        }
        Update: {
          amount?: number
          id?: string
          milestone?: number
          paid_at?: string | null
          paid_ref?: string | null
          penalty?: number
          project?: string
          ref?: string
          status?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_invoices_project_fkey"
            columns: ["project"]
            isOneToOne: false
            referencedRelation: "gov_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_ledger: {
        Row: {
          at: string
          balance: number
          delta: number
          id: number
          ref: string | null
          src: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          balance: number
          delta: number
          id?: number
          ref?: string | null
          src?: string
        }
        Update: {
          at?: string
          balance?: number
          delta?: number
          id?: number
          ref?: string | null
          src?: string
        }
        Relationships: []
      }
      gov_meeting_att: {
        Row: {
          joined_at: string
          meeting: string
          player_id: string
          seat: number
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          meeting: string
          player_id: string
          seat: number
        }
        Update: {
          joined_at?: string
          meeting?: string
          player_id?: string
          seat?: number
        }
        Relationships: [
          {
            foreignKeyName: "gov_meeting_att_meeting_fkey"
            columns: ["meeting"]
            isOneToOne: false
            referencedRelation: "gov_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_meeting_att_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_meetings: {
        Row: {
          agenda: NonNullable<Json>
          created_at: string
          ended_at: string | null
          host: string | null
          id: string
          invited: string[]
          kind: string
          minutes: string
          ref: string
          starts_at: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          agenda?: NonNullable<Json>
          created_at?: string
          ended_at?: string | null
          host?: string | null
          id?: string
          invited?: string[]
          kind?: string
          minutes?: string
          ref: string
          starts_at: string
          status?: string
          title: string
        }
        Update: {
          agenda?: NonNullable<Json>
          created_at?: string
          ended_at?: string | null
          host?: string | null
          id?: string
          invited?: string[]
          kind?: string
          minutes?: string
          ref?: string
          starts_at?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_meetings_host_fkey"
            columns: ["host"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_ministries: {
        Row: {
          budget: number
          code: string
          duties: string
          name: string
          office_code: string
          perm_sec: string | null
          reserved: number
          sort: number
          spent: number
        }
        ComputedFields: never
        Insert: {
          budget?: number
          code: string
          duties?: string
          name: string
          office_code: string
          perm_sec?: string | null
          reserved?: number
          sort?: number
          spent?: number
        }
        Update: {
          budget?: number
          code?: string
          duties?: string
          name?: string
          office_code?: string
          perm_sec?: string | null
          reserved?: number
          sort?: number
          spent?: number
        }
        Relationships: [
          {
            foreignKeyName: "gov_ministries_perm_sec_fkey"
            columns: ["perm_sec"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_motion_votes: {
        Row: {
          motion: string
          player_id: string
          yes: boolean
        }
        ComputedFields: never
        Insert: {
          motion: string
          player_id: string
          yes: boolean
        }
        Update: {
          motion?: string
          player_id?: string
          yes?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "gov_motion_votes_motion_fkey"
            columns: ["motion"]
            isOneToOne: false
            referencedRelation: "gov_motions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_motion_votes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_motions: {
        Row: {
          closed_at: string | null
          created_at: string
          id: string
          meeting: string
          proposed_by: string | null
          status: string
          text: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          id?: string
          meeting: string
          proposed_by?: string | null
          status?: string
          text: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          id?: string
          meeting?: string
          proposed_by?: string | null
          status?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_motions_meeting_fkey"
            columns: ["meeting"]
            isOneToOne: false
            referencedRelation: "gov_meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_offices: {
        Row: {
          appointed_by: string | null
          code: string
          elected: boolean
          rank: number
          salary: number
          seats: number
          term_days: number
          title: string
        }
        ComputedFields: never
        Insert: {
          appointed_by?: string | null
          code: string
          elected?: boolean
          rank: number
          salary: number
          seats?: number
          term_days?: number
          title: string
        }
        Update: {
          appointed_by?: string | null
          code?: string
          elected?: boolean
          rank?: number
          salary?: number
          seats?: number
          term_days?: number
          title?: string
        }
        Relationships: []
      }
      gov_petitions: {
        Row: {
          body: string
          created_at: string
          dept: string
          handled_by: string | null
          history: NonNullable<Json>
          id: string
          player_id: string
          ref: string | null
          reply: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          dept: string
          handled_by?: string | null
          history?: NonNullable<Json>
          id?: string
          player_id: string
          ref?: string | null
          reply?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          dept?: string
          handled_by?: string | null
          history?: NonNullable<Json>
          id?: string
          player_id?: string
          ref?: string | null
          reply?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_petitions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_policy: {
        Row: {
          key: string
          until: string | null
          val: number
        }
        ComputedFields: never
        Insert: {
          key: string
          until?: string | null
          val: number
        }
        Update: {
          key?: string
          until?: string | null
          val?: number
        }
        Relationships: []
      }
      gov_positions: {
        Row: {
          cap: number
          code: string
          min_corp: number
          ministry: string | null
          qual: string
          rank: number
          salary: number
          title: string
        }
        ComputedFields: never
        Insert: {
          cap?: number
          code: string
          min_corp?: number
          ministry?: string | null
          qual?: string
          rank: number
          salary: number
          title: string
        }
        Update: {
          cap?: number
          code?: string
          min_corp?: number
          ministry?: string | null
          qual?: string
          rank?: number
          salary?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_positions_ministry_fkey"
            columns: ["ministry"]
            isOneToOne: false
            referencedRelation: "gov_ministries"
            referencedColumns: ["code"]
          },
        ]
      }
      gov_projects: {
        Row: {
          approved_by: string | null
          category: string
          commissioned_at: string | null
          company: string | null
          contract_amount: number | null
          contractor: string | null
          created_at: string
          deadline_at: string | null
          description: string
          est_cost: number
          finance_by: string | null
          id: string
          ministry: string
          note: string | null
          paid: number
          progress: number
          proposer: string | null
          ref: string
          scale: number
          site: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          category: string
          commissioned_at?: string | null
          company?: string | null
          contract_amount?: number | null
          contractor?: string | null
          created_at?: string
          deadline_at?: string | null
          description?: string
          est_cost: number
          finance_by?: string | null
          id?: string
          ministry: string
          note?: string | null
          paid?: number
          progress?: number
          proposer?: string | null
          ref: string
          scale?: number
          site: string
          status?: string
          title: string
        }
        Update: {
          approved_by?: string | null
          category?: string
          commissioned_at?: string | null
          company?: string | null
          contract_amount?: number | null
          contractor?: string | null
          created_at?: string
          deadline_at?: string | null
          description?: string
          est_cost?: number
          finance_by?: string | null
          id?: string
          ministry?: string
          note?: string | null
          paid?: number
          progress?: number
          proposer?: string | null
          ref?: string
          scale?: number
          site?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_projects_category_fkey"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "gov_categories"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "gov_projects_contractor_fkey"
            columns: ["contractor"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_projects_ministry_fkey"
            columns: ["ministry"]
            isOneToOne: false
            referencedRelation: "gov_ministries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "gov_projects_proposer_fkey"
            columns: ["proposer"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gov_projects_site_fkey"
            columns: ["site"]
            isOneToOne: false
            referencedRelation: "gov_sites"
            referencedColumns: ["code"]
          },
        ]
      }
      gov_shifts: {
        Row: {
          at: string
          id: number
          paid: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          paid?: number
          player_id: string
        }
        Update: {
          at?: string
          id?: number
          paid?: number
          player_id?: string
        }
        Relationships: []
      }
      gov_sites: {
        Row: {
          code: string
          kind: string
          label: string
          road_idx: number | null
          x: number
          yaw: number
          z: number
        }
        ComputedFields: never
        Insert: {
          code: string
          kind: string
          label: string
          road_idx?: number | null
          x?: number
          yaw?: number
          z?: number
        }
        Update: {
          code?: string
          kind?: string
          label?: string
          road_idx?: number | null
          x?: number
          yaw?: number
          z?: number
        }
        Relationships: []
      }
      gov_tenders: {
        Row: {
          closes_at: string
          created_at: string
          created_by: string | null
          id: string
          project: string
          status: string
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          created_at?: string
          created_by?: string | null
          id?: string
          project: string
          status?: string
        }
        Update: {
          closes_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          project?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gov_tenders_project_fkey"
            columns: ["project"]
            isOneToOne: true
            referencedRelation: "gov_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      gov_treasury: {
        Row: {
          balance: number
          id: number
        }
        ComputedFields: never
        Insert: {
          balance?: number
          id?: number
        }
        Update: {
          balance?: number
          id?: number
        }
        Relationships: []
      }
      gov_txn: {
        Row: {
          amount: number
          at: string
          by_player: string | null
          kind: string
          ministry: string | null
          note: string | null
          project: string | null
          ref: string
          to_player: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          at?: string
          by_player?: string | null
          kind: string
          ministry?: string | null
          note?: string | null
          project?: string | null
          ref: string
          to_player?: string | null
        }
        Update: {
          amount?: number
          at?: string
          by_player?: string | null
          kind?: string
          ministry?: string | null
          note?: string | null
          project?: string | null
          ref?: string
          to_player?: string | null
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
        ComputedFields: never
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
        ComputedFields: never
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
      home_layout: {
        Row: {
          placements: NonNullable<Json>
          player_id: string
          updated_at: string
          walls: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          placements?: NonNullable<Json>
          player_id: string
          updated_at?: string
          walls?: NonNullable<Json>
        }
        Update: {
          placements?: NonNullable<Json>
          player_id?: string
          updated_at?: string
          walls?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "home_layout_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      home_likes: {
        Row: {
          day: string
          liker_id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          liker_id: string
          owner_id: string
        }
        Update: {
          day?: string
          liker_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_likes_liker_id_fkey"
            columns: ["liker_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_likes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      home_party: {
        Row: {
          ends_at: string
          host_id: string
          started_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          host_id: string
          started_at?: string
          title?: string
        }
        Update: {
          ends_at?: string
          host_id?: string
          started_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_party_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      home_party_guests: {
        Row: {
          guest_id: string
          host_id: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          guest_id: string
          host_id: string
          started_at: string
        }
        Update: {
          guest_id?: string
          host_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_party_guests_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_party_guests_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      home_showcase: {
        Row: {
          best_level: number
          is_public: boolean
          likes: number
          player_id: string
          relax_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          best_level?: number
          is_public?: boolean
          likes?: number
          player_id: string
          relax_at?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          best_level?: number
          is_public?: boolean
          likes?: number
          player_id?: string
          relax_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_showcase_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_access_log: {
        Row: {
          at: string
          id: number
          patient: string
          staff: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: number
          patient: string
          staff: string
        }
        Update: {
          at?: string
          id?: number
          patient?: string
          staff?: string
        }
        Relationships: []
      }
      hosp_admissions: {
        Row: {
          admitted_at: string
          bed: number
          discharged_at: string | null
          doctor: string
          hp_in: number | null
          id: string
          notes: NonNullable<Json>
          patient: string
          reason: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admitted_at?: string
          bed: number
          discharged_at?: string | null
          doctor: string
          hp_in?: number | null
          id?: string
          notes?: NonNullable<Json>
          patient: string
          reason?: string
          status?: string
        }
        Update: {
          admitted_at?: string
          bed?: number
          discharged_at?: string | null
          doctor?: string
          hp_in?: number | null
          id?: string
          notes?: NonNullable<Json>
          patient?: string
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_admissions_bed_fkey"
            columns: ["bed"]
            isOneToOne: false
            referencedRelation: "hosp_beds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_admissions_patient_fkey"
            columns: ["patient"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_ambulance: {
        Row: {
          arrived_at: string | null
          created_at: string
          eta_s: number
          id: string
          note: string
          player_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          arrived_at?: string | null
          created_at?: string
          eta_s: number
          id?: string
          note?: string
          player_id: string
          status?: string
        }
        Update: {
          arrived_at?: string | null
          created_at?: string
          eta_s?: number
          id?: string
          note?: string
          player_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_ambulance_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_applications: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          note: string
          player_id: string
          position: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          note?: string
          player_id: string
          position: string
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          note?: string
          player_id?: string
          position?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_applications_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_applications_position_fkey"
            columns: ["position"]
            isOneToOne: false
            referencedRelation: "hosp_positions"
            referencedColumns: ["code"]
          },
        ]
      }
      hosp_appointments: {
        Row: {
          created_at: string
          dept: string
          id: string
          player_id: string
          slot: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dept: string
          id?: string
          player_id: string
          slot: string
          status?: string
        }
        Update: {
          created_at?: string
          dept?: string
          id?: string
          player_id?: string
          slot?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_appointments_dept_fkey"
            columns: ["dept"]
            isOneToOne: false
            referencedRelation: "hosp_departments"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "hosp_appointments_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_beds: {
        Row: {
          id: number
          label: string
          ward: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          label: string
          ward: string
        }
        Update: {
          id?: number
          label?: string
          ward?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_beds_ward_fkey"
            columns: ["ward"]
            isOneToOne: false
            referencedRelation: "hosp_wards"
            referencedColumns: ["code"]
          },
        ]
      }
      hosp_departments: {
        Row: {
          code: string
          name: string
          queue: boolean
          sort: number
        }
        ComputedFields: never
        Insert: {
          code: string
          name: string
          queue?: boolean
          sort?: number
        }
        Update: {
          code?: string
          name?: string
          queue?: boolean
          sort?: number
        }
        Relationships: []
      }
      hosp_drugs: {
        Row: {
          code: string
          hp: number
          name: string
          price: number
        }
        ComputedFields: never
        Insert: {
          code: string
          hp?: number
          name: string
          price: number
        }
        Update: {
          code?: string
          hp?: number
          name?: string
          price?: number
        }
        Relationships: []
      }
      hosp_invoices: {
        Row: {
          admission: string | null
          ambulance: string | null
          amount: number
          created_at: string
          created_by: string | null
          id: string
          kind: string
          label: string
          order_id: string | null
          paid_at: string | null
          patient: string
          ref: string
          rx_id: string | null
          status: string
          visit: string | null
        }
        ComputedFields: never
        Insert: {
          admission?: string | null
          ambulance?: string | null
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          label: string
          order_id?: string | null
          paid_at?: string | null
          patient: string
          ref: string
          rx_id?: string | null
          status?: string
          visit?: string | null
        }
        Update: {
          admission?: string | null
          ambulance?: string | null
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          label?: string
          order_id?: string | null
          paid_at?: string | null
          patient?: string
          ref?: string
          rx_id?: string | null
          status?: string
          visit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hosp_invoices_patient_fkey"
            columns: ["patient"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_orders: {
        Row: {
          created_at: string
          done_at: string | null
          done_by: string | null
          id: string
          kind: string
          ordered_by: string
          patient: string
          result: string | null
          status: string
          test: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          kind: string
          ordered_by: string
          patient: string
          result?: string | null
          status?: string
          test: string
          visit: string
        }
        Update: {
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          id?: string
          kind?: string
          ordered_by?: string
          patient?: string
          result?: string | null
          status?: string
          test?: string
          visit?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_orders_test_fkey"
            columns: ["test"]
            isOneToOne: false
            referencedRelation: "hosp_tests"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "hosp_orders_visit_fkey"
            columns: ["visit"]
            isOneToOne: false
            referencedRelation: "hosp_visits"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_patients: {
        Row: {
          allergies: string
          blood: string | null
          contact: string
          patient_no: string
          player_id: string
          registered_at: string
          registered_by: string | null
        }
        ComputedFields: never
        Insert: {
          allergies?: string
          blood?: string | null
          contact?: string
          patient_no: string
          player_id: string
          registered_at?: string
          registered_by?: string | null
        }
        Update: {
          allergies?: string
          blood?: string | null
          contact?: string
          patient_no?: string
          player_id?: string
          registered_at?: string
          registered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hosp_patients_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_positions: {
        Row: {
          clin: boolean
          code: string
          dept: string
          medrank: number
          prereq_from: string[]
          prereq_shifts: number
          req: string
          salary: number
          shift: string
          single: boolean
          sort: number
          title: string
          ward: boolean
        }
        ComputedFields: never
        Insert: {
          clin?: boolean
          code: string
          dept: string
          medrank?: number
          prereq_from?: string[]
          prereq_shifts?: number
          req: string
          salary: number
          shift: string
          single?: boolean
          sort?: number
          title: string
          ward?: boolean
        }
        Update: {
          clin?: boolean
          code?: string
          dept?: string
          medrank?: number
          prereq_from?: string[]
          prereq_shifts?: number
          req?: string
          salary?: number
          shift?: string
          single?: boolean
          sort?: number
          title?: string
          ward?: boolean
        }
        Relationships: []
      }
      hosp_queue: {
        Row: {
          called_at: string | null
          complaint: string
          created_at: string
          dept: string
          doctor: string | null
          id: string
          player_id: string
          priority: number
          status: string
          ticket: number
        }
        ComputedFields: never
        Insert: {
          called_at?: string | null
          complaint?: string
          created_at?: string
          dept: string
          doctor?: string | null
          id?: string
          player_id: string
          priority?: number
          status?: string
          ticket: number
        }
        Update: {
          called_at?: string | null
          complaint?: string
          created_at?: string
          dept?: string
          doctor?: string | null
          id?: string
          player_id?: string
          priority?: number
          status?: string
          ticket?: number
        }
        Relationships: [
          {
            foreignKeyName: "hosp_queue_dept_fkey"
            columns: ["dept"]
            isOneToOne: false
            referencedRelation: "hosp_departments"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "hosp_queue_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_rx: {
        Row: {
          created_at: string
          dispensed_at: string | null
          dispensed_by: string | null
          doctor: string
          dosage: string
          drug: string
          id: string
          patient: string
          qty: number
          status: string
          visit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispensed_at?: string | null
          dispensed_by?: string | null
          doctor: string
          dosage?: string
          drug: string
          id?: string
          patient: string
          qty?: number
          status?: string
          visit: string
        }
        Update: {
          created_at?: string
          dispensed_at?: string | null
          dispensed_by?: string | null
          doctor?: string
          dosage?: string
          drug?: string
          id?: string
          patient?: string
          qty?: number
          status?: string
          visit?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_rx_drug_fkey"
            columns: ["drug"]
            isOneToOne: false
            referencedRelation: "hosp_drugs"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "hosp_rx_visit_fkey"
            columns: ["visit"]
            isOneToOne: false
            referencedRelation: "hosp_visits"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_shifts: {
        Row: {
          at: string
          id: string
          paid: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          paid?: number
          player_id: string
        }
        Update: {
          at?: string
          id?: string
          paid?: number
          player_id?: string
        }
        Relationships: []
      }
      hosp_staff: {
        Row: {
          attendance: number
          emp_no: string
          hired_at: string
          last_shift: string | null
          owed: number
          player_id: string
          position: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attendance?: number
          emp_no: string
          hired_at?: string
          last_shift?: string | null
          owed?: number
          player_id: string
          position: string
          status?: string
        }
        Update: {
          attendance?: number
          emp_no?: string
          hired_at?: string
          last_shift?: string | null
          owed?: number
          player_id?: string
          position?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_staff_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_staff_position_fkey"
            columns: ["position"]
            isOneToOne: false
            referencedRelation: "hosp_positions"
            referencedColumns: ["code"]
          },
        ]
      }
      hosp_tests: {
        Row: {
          code: string
          kind: string
          name: string
          price: number
        }
        ComputedFields: never
        Insert: {
          code: string
          kind: string
          name: string
          price: number
        }
        Update: {
          code?: string
          kind?: string
          name?: string
          price?: number
        }
        Relationships: []
      }
      hosp_visits: {
        Row: {
          complaint: string
          created_at: string
          diagnosis: string
          doctor: string
          findings: string
          hp_after: number | null
          hp_before: number | null
          id: string
          notes: string
          patient: string
          referral: string
          service: string
        }
        ComputedFields: never
        Insert: {
          complaint?: string
          created_at?: string
          diagnosis?: string
          doctor: string
          findings?: string
          hp_after?: number | null
          hp_before?: number | null
          id?: string
          notes?: string
          patient: string
          referral?: string
          service: string
        }
        Update: {
          complaint?: string
          created_at?: string
          diagnosis?: string
          doctor?: string
          findings?: string
          hp_after?: number | null
          hp_before?: number | null
          id?: string
          notes?: string
          patient?: string
          referral?: string
          service?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_visits_patient_fkey"
            columns: ["patient"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_wards: {
        Row: {
          code: string
          name: string
          rate: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          code: string
          name: string
          rate: number
          sort: number
        }
        Update: {
          code?: string
          name?: string
          rate?: number
          sort?: number
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      lagos_character_slots: {
        Row: {
          display_name: string
          gender: string
          hair_color: string
          hair_style: string
          id: string
          outfit_style: string
          player_id: string
          shirt_color: string
          skin_tone: string
          slot_no: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          gender: string
          hair_color?: string
          hair_style?: string
          id?: string
          outfit_style?: string
          player_id: string
          shirt_color?: string
          skin_tone?: string
          slot_no: number
          updated_at?: string
        }
        Update: {
          display_name?: string
          gender?: string
          hair_color?: string
          hair_style?: string
          id?: string
          outfit_style?: string
          player_id?: string
          shirt_color?: string
          skin_tone?: string
          slot_no?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_character_slots_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_billboards: {
        Row: {
          active: boolean
          created_at: string
          expires_at: string | null
          id: string
          location_id: string | null
          message: string
          priority: number
          title: string
          tone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          location_id?: string | null
          message: string
          priority?: number
          title: string
          tone?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          expires_at?: string | null
          id?: string
          location_id?: string | null
          message?: string
          priority?: number
          title?: string
          tone?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_billboards_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_chat: {
        Row: {
          created_at: string
          display_name: string
          id: string
          location_id: string | null
          message: string
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          location_id?: string | null
          message: string
          player_id?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          location_id?: string | null
          message?: string
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_chat_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lagos_hustle_chat_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_home_actions: {
        Row: {
          action: string
          player_id: string
          ready_at: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          player_id: string
          ready_at: string
          started_at: string
        }
        Update: {
          action?: string
          player_id?: string
          ready_at?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_home_actions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_pos: {
        Row: {
          capital: number
          enabled: boolean
          hourly_yield: number
          last_yield_at: string
          player_id: string
          upkeep: number
        }
        ComputedFields: never
        Insert: {
          capital?: number
          enabled?: boolean
          hourly_yield?: number
          last_yield_at?: string
          player_id: string
          upkeep?: number
        }
        Update: {
          capital?: number
          enabled?: boolean
          hourly_yield?: number
          last_yield_at?: string
          player_id?: string
          upkeep?: number
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_pos_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_state: {
        Row: {
          active_event: string | null
          auto_debit: boolean
          background: string
          bladder: number
          corporate_influence: number
          corporate_skill: number
          decay_multiplier: number
          energy: number
          event_expires_at: string | null
          fun: number
          haggling: number
          health: number
          hospitalized: boolean
          housing_tier: number
          housing_value: number
          hunger: number
          hygiene: number
          last_tick_at: string
          player_id: string
          rent_due_at: string
          social: number
          social_status: number
          stamina: number
          street_smarts: number
          tech_skill: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_event?: string | null
          auto_debit?: boolean
          background?: string
          bladder?: number
          corporate_influence?: number
          corporate_skill?: number
          decay_multiplier?: number
          energy?: number
          event_expires_at?: string | null
          fun?: number
          haggling?: number
          health?: number
          hospitalized?: boolean
          housing_tier?: number
          housing_value?: number
          hunger?: number
          hygiene?: number
          last_tick_at?: string
          player_id: string
          rent_due_at?: string
          social?: number
          social_status?: number
          stamina?: number
          street_smarts?: number
          tech_skill?: number
          updated_at?: string
        }
        Update: {
          active_event?: string | null
          auto_debit?: boolean
          background?: string
          bladder?: number
          corporate_influence?: number
          corporate_skill?: number
          decay_multiplier?: number
          energy?: number
          event_expires_at?: string | null
          fun?: number
          haggling?: number
          health?: number
          hospitalized?: boolean
          housing_tier?: number
          housing_value?: number
          hunger?: number
          hygiene?: number
          last_tick_at?: string
          player_id?: string
          rent_due_at?: string
          social?: number
          social_status?: number
          stamina?: number
          street_smarts?: number
          tech_skill?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_state_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_transfers: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          receiver_player_id: string
          sender_player_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind?: string
          receiver_player_id: string
          sender_player_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          receiver_player_id?: string
          sender_player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_transfers_receiver_player_id_fkey"
            columns: ["receiver_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lagos_hustle_transfers_sender_player_id_fkey"
            columns: ["sender_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_venue_actions: {
        Row: {
          action: string
          player_id: string
          ready_at: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          player_id: string
          ready_at: string
          started_at?: string
        }
        Update: {
          action?: string
          player_id?: string
          ready_at?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_venue_actions_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_work_history: {
        Row: {
          action: string
          finished_at: string
          id: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          finished_at?: string
          id?: number
          player_id: string
        }
        Update: {
          action?: string
          finished_at?: string
          id?: number
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_work_history_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_hustle_work_shifts: {
        Row: {
          action: string
          cooldown_until: string
          finished: boolean
          player_id: string
          ready_at: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          cooldown_until?: string
          finished?: boolean
          player_id: string
          ready_at: string
          started_at: string
        }
        Update: {
          action?: string
          cooldown_until?: string
          finished?: boolean
          player_id?: string
          ready_at?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_hustle_work_shifts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_trade_accounts: {
        Row: {
          btc_qty: number
          updated_at: string
          usd_qty: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          btc_qty?: number
          updated_at?: string
          usd_qty?: number
          user_id: string
        }
        Update: {
          btc_qty?: number
          updated_at?: string
          usd_qty?: number
          user_id?: string
        }
        Relationships: []
      }
      lagos_trade_ledger: {
        Row: {
          asset: string
          created_at: string
          id: string
          price: number
          quantity: number
          side: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          created_at?: string
          id?: string
          price: number
          quantity: number
          side: string
          user_id: string
        }
        Update: {
          asset?: string
          created_at?: string
          id?: string
          price?: number
          quantity?: number
          side?: string
          user_id?: string
        }
        Relationships: []
      }
      lagos_venue_group_participants: {
        Row: {
          joined_at: string
          player_id: string
          rewarded_at: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          player_id: string
          rewarded_at?: string | null
          session_id: string
        }
        Update: {
          joined_at?: string
          player_id?: string
          rewarded_at?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_venue_group_participants_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lagos_venue_group_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "lagos_venue_group_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      lagos_venue_group_sessions: {
        Row: {
          activity_kind: string
          completed_at: string | null
          created_at: string
          host_player_id: string
          id: string
          location_id: string
          ready_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          activity_kind: string
          completed_at?: string | null
          created_at?: string
          host_player_id: string
          id?: string
          location_id: string
          ready_at: string
          status?: string
        }
        Update: {
          activity_kind?: string
          completed_at?: string | null
          created_at?: string
          host_player_id?: string
          id?: string
          location_id?: string
          ready_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lagos_venue_group_sessions_host_player_id_fkey"
            columns: ["host_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lagos_venue_group_sessions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
          activity_config: NonNullable<Json>
          city_id: string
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
          region: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_config?: NonNullable<Json>
          city_id?: string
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
          region?: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          activity_config?: NonNullable<Json>
          city_id?: string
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
          region?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      map_marks: {
        Row: {
          city_id: string
          created_at: string
          id: string
          label: string
          map_x: number
          map_y: number
          player_id: string
          player_name: string
        }
        ComputedFields: never
        Insert: {
          city_id?: string
          created_at?: string
          id?: string
          label?: string
          map_x: number
          map_y: number
          player_id: string
          player_name: string
        }
        Update: {
          city_id?: string
          created_at?: string
          id?: string
          label?: string
          map_x?: number
          map_y?: number
          player_id?: string
          player_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_marks_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_claims: {
        Row: {
          claimed_at: string
          mission_id: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          mission_id: string
          player_id: string
        }
        Update: {
          claimed_at?: string
          mission_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_claims_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_complaints: {
        Row: {
          body: string
          closed_at: string | null
          created_at: string
          handled_by: string | null
          id: string
          player_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          player_id: string
          status?: string
        }
        Update: {
          body?: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          player_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "mk_complaints_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mk_complaints_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_goods: {
        Row: {
          code: string
          dept: string
          hunger: number
          item_id: string | null
          kind: string
          name: string
          retail: number
          shop: string | null
          wholesale: number
        }
        ComputedFields: never
        Insert: {
          code: string
          dept: string
          hunger?: number
          item_id?: string | null
          kind: string
          name: string
          retail: number
          shop?: string | null
          wholesale: number
        }
        Update: {
          code?: string
          dept?: string
          hunger?: number
          item_id?: string | null
          kind?: string
          name?: string
          retail?: number
          shop?: string | null
          wholesale?: number
        }
        Relationships: [
          {
            foreignKeyName: "mk_goods_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_log: {
        Row: {
          amount: number
          created_at: string
          id: number
          kind: string
          note: string | null
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: number
          kind: string
          note?: string | null
          player_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: number
          kind?: string
          note?: string | null
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mk_log_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_orders: {
        Row: {
          created_at: string
          dest: string
          done_at: string | null
          id: string
          rep: number
          reward: number
          status: string
          taken_at: string | null
          taken_by: string | null
          title: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dest: string
          done_at?: string | null
          id?: string
          rep: number
          reward: number
          status?: string
          taken_at?: string | null
          taken_by?: string | null
          title: string
          xp: number
        }
        Update: {
          created_at?: string
          dest?: string
          done_at?: string | null
          id?: string
          rep?: number
          reward?: number
          status?: string
          taken_at?: string | null
          taken_by?: string | null
          title?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "mk_orders_taken_by_fkey"
            columns: ["taken_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_permits: {
        Row: {
          expires_at: string
          kind: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          kind: string
          player_id: string
        }
        Update: {
          expires_at?: string
          kind?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mk_permits_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_profile: {
        Row: {
          player_id: string
          rep: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          player_id: string
          rep?: number
          xp?: number
        }
        Update: {
          player_id?: string
          rep?: number
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "mk_profile_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_stalls: {
        Row: {
          assistant_id: string | null
          biz_name: string | null
          buy_price: number | null
          cash: number
          dept: string
          floor: number
          id: string
          kind: string
          label: string
          last_tick: string | null
          owner_id: string | null
          region: string
          rent: number
          rented_until: string | null
          rep: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          assistant_id?: string | null
          biz_name?: string | null
          buy_price?: number | null
          cash?: number
          dept: string
          floor?: number
          id: string
          kind: string
          label: string
          last_tick?: string | null
          owner_id?: string | null
          region?: string
          rent?: number
          rented_until?: string | null
          rep?: number
          xp?: number
        }
        Update: {
          assistant_id?: string | null
          biz_name?: string | null
          buy_price?: number | null
          cash?: number
          dept?: string
          floor?: number
          id?: string
          kind?: string
          label?: string
          last_tick?: string | null
          owner_id?: string | null
          region?: string
          rent?: number
          rented_until?: string | null
          rep?: number
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "mk_stalls_assistant_id_fkey"
            columns: ["assistant_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mk_stalls_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      mk_stock: {
        Row: {
          good_code: string
          price: number
          qty: number
          stall_id: string
        }
        ComputedFields: never
        Insert: {
          good_code: string
          price: number
          qty?: number
          stall_id: string
        }
        Update: {
          good_code?: string
          price?: number
          qty?: number
          stall_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mk_stock_good_code_fkey"
            columns: ["good_code"]
            isOneToOne: false
            referencedRelation: "mk_goods"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "mk_stock_stall_id_fkey"
            columns: ["stall_id"]
            isOneToOne: false
            referencedRelation: "mk_stalls"
            referencedColumns: ["id"]
          },
        ]
      }
      nc_bookings: {
        Row: {
          created_at: string
          event_date: string
          guests: number
          id: string
          note: string
          occasion: string
          player_id: string
          price: number
          status: string
          type_slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date: string
          guests: number
          id?: string
          note?: string
          occasion: string
          player_id: string
          price: number
          status?: string
          type_slug: string
        }
        Update: {
          created_at?: string
          event_date?: string
          guests?: number
          id?: string
          note?: string
          occasion?: string
          player_id?: string
          price?: number
          status?: string
          type_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_bookings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nc_bookings_type_slug_fkey"
            columns: ["type_slug"]
            isOneToOne: false
            referencedRelation: "nc_ticket_types"
            referencedColumns: ["slug"]
          },
        ]
      }
      nc_config: {
        Row: {
          always_open: boolean
          close_hour: number
          enabled: boolean
          id: number
          lounge_enabled: boolean
          open_hour: number
          pool_enabled: boolean
          updated_at: string
          vip_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          always_open?: boolean
          close_hour?: number
          enabled?: boolean
          id?: number
          lounge_enabled?: boolean
          open_hour?: number
          pool_enabled?: boolean
          updated_at?: string
          vip_enabled?: boolean
        }
        Update: {
          always_open?: boolean
          close_hour?: number
          enabled?: boolean
          id?: number
          lounge_enabled?: boolean
          open_hour?: number
          pool_enabled?: boolean
          updated_at?: string
          vip_enabled?: boolean
        }
        Relationships: []
      }
      nc_dj: {
        Row: {
          granted_at: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          player_id: string
        }
        Update: {
          granted_at?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_dj_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      nc_menu: {
        Row: {
          emoji: string
          enabled: boolean
          name: string
          price: number
          slug: string
          sort: number
          venue: string
        }
        ComputedFields: never
        Insert: {
          emoji?: string
          enabled?: boolean
          name: string
          price: number
          slug: string
          sort?: number
          venue?: string
        }
        Update: {
          emoji?: string
          enabled?: boolean
          name?: string
          price?: number
          slug?: string
          sort?: number
          venue?: string
        }
        Relationships: []
      }
      nc_table_reservations: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          player_id: string
          table_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          player_id: string
          table_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          player_id?: string
          table_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_table_reservations_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nc_table_reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "nc_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      nc_tables: {
        Row: {
          enabled: boolean
          id: string
          name: string
          price: number
          seats: number
          sort: number
          venue: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: string
          name: string
          price?: number
          seats?: number
          sort?: number
          venue: string
        }
        Update: {
          enabled?: boolean
          id?: string
          name?: string
          price?: number
          seats?: number
          sort?: number
          venue?: string
        }
        Relationships: []
      }
      nc_ticket_types: {
        Row: {
          blurb: string
          enabled: boolean
          name: string
          price: number
          slug: string
          sort: number
          valid_minutes: number
          venue: string
          vip: boolean
        }
        ComputedFields: never
        Insert: {
          blurb?: string
          enabled?: boolean
          name: string
          price?: number
          slug: string
          sort?: number
          valid_minutes?: number
          venue?: string
          vip?: boolean
        }
        Update: {
          blurb?: string
          enabled?: boolean
          name?: string
          price?: number
          slug?: string
          sort?: number
          valid_minutes?: number
          venue?: string
          vip?: boolean
        }
        Relationships: []
      }
      nc_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          player_id: string
          price: number
          type_slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          player_id: string
          price: number
          type_slug: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          player_id?: string
          price?: number
          type_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_tickets_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nc_tickets_type_slug_fkey"
            columns: ["type_slug"]
            isOneToOne: false
            referencedRelation: "nc_ticket_types"
            referencedColumns: ["slug"]
          },
        ]
      }
      nc_visits: {
        Row: {
          at: string
          floor: number
          id: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          floor: number
          id?: number
          player_id: string
        }
        Update: {
          at?: string
          floor?: number
          id?: number
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_visits_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      newcomer_progress: {
        Row: {
          claimed_at: string | null
          created_at: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          player_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "newcomer_progress_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
      p2p_requests: {
        Row: {
          amount: number
          created_at: string
          from_id: string
          id: string
          note: string
          status: string
          to_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          from_id: string
          id?: string
          note?: string
          status?: string
          to_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          from_id?: string
          id?: string
          note?: string
          status?: string
          to_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "p2p_requests_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "p2p_requests_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      parties: {
        Row: {
          acronym: string
          chairman: string | null
          color: string
          created_at: string
          fund: number
          id: string
          name: string
          slogan: string
        }
        ComputedFields: never
        Insert: {
          acronym: string
          chairman?: string | null
          color?: string
          created_at?: string
          fund?: number
          id?: string
          name: string
          slogan?: string
        }
        Update: {
          acronym?: string
          chairman?: string | null
          color?: string
          created_at?: string
          fund?: number
          id?: string
          name?: string
          slogan?: string
        }
        Relationships: [
          {
            foreignKeyName: "parties_chairman_fkey"
            columns: ["chairman"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      party_members: {
        Row: {
          joined_at: string
          party_id: string
          player_id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          party_id: string
          player_id: string
          role?: string
        }
        Update: {
          joined_at?: string
          party_id?: string
          player_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "party_members_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "parties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "party_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      pd_reports: {
        Row: {
          body: string
          closed_at: string | null
          created_at: string
          handled_by: string | null
          id: string
          kind: string
          note: string | null
          player_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          body: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          kind: string
          note?: string | null
          player_id: string
          status?: string
        }
        Update: {
          body?: string
          closed_at?: string | null
          created_at?: string
          handled_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          player_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pd_reports_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pd_reports_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_achievements: {
        Row: {
          earned_at: string
          key: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          earned_at?: string
          key: string
          player_id: string
        }
        Update: {
          earned_at?: string
          key?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_achievements_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_activity_log: {
        Row: {
          action: string
          at: string
          id: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          id?: number
          player_id: string
        }
        Update: {
          action?: string
          at?: string
          id?: number
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_activity_log_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_boosts: {
        Row: {
          fly: boolean
          levitate: boolean
          player_id: string
          speed: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          fly?: boolean
          levitate?: boolean
          player_id: string
          speed?: number
          updated_at?: string
        }
        Update: {
          fly?: boolean
          levitate?: boolean
          player_id?: string
          speed?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_boosts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_cars: {
        Row: {
          active: boolean
          car_id: string
          created_at: string
          id: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          car_id: string
          created_at?: string
          id?: string
          player_id: string
        }
        Update: {
          active?: boolean
          car_id?: string
          created_at?: string
          id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_cars_car_id_fkey"
            columns: ["car_id"]
            isOneToOne: false
            referencedRelation: "car_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_cars_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_character_usage: {
        Row: {
          first_used_at: string
          id: number
          last_used_at: string
          model_id: string
          model_label: string
          player_id: string
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          first_used_at?: string
          id?: number
          last_used_at?: string
          model_id: string
          model_label: string
          player_id: string
          uses_count?: number
        }
        Update: {
          first_used_at?: string
          id?: number
          last_used_at?: string
          model_id?: string
          model_label?: string
          player_id?: string
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_character_usage_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_children: {
        Row: {
          adopted_at: string
          catalog_id: string
          fed_at: string | null
          gender: string
          grade: number
          id: string
          last_school_day: string | null
          last_tick: string
          mood: number
          name: string
          neglect_since: string | null
          played_at: string | null
          player_id: string
          satiety: number
          school: boolean
          start_age: number
          status: string
          studied_at: string | null
          tuition_through: string | null
          _child_json: Json | null
        }
        ComputedFields: "_child_json"
        Insert: {
          adopted_at?: string
          catalog_id: string
          fed_at?: string | null
          gender: string
          grade?: number
          id?: string
          last_school_day?: string | null
          last_tick?: string
          mood?: number
          name: string
          neglect_since?: string | null
          played_at?: string | null
          player_id: string
          satiety?: number
          school?: boolean
          start_age: number
          status?: string
          studied_at?: string | null
          tuition_through?: string | null
        }
        Update: {
          adopted_at?: string
          catalog_id?: string
          fed_at?: string | null
          gender?: string
          grade?: number
          id?: string
          last_school_day?: string | null
          last_tick?: string
          mood?: number
          name?: string
          neglect_since?: string | null
          played_at?: string | null
          player_id?: string
          satiety?: number
          school?: boolean
          start_age?: number
          status?: string
          studied_at?: string | null
          tuition_through?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_children_catalog_id_fkey"
            columns: ["catalog_id"]
            isOneToOne: false
            referencedRelation: "child_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_children_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_encounters: {
        Row: {
          id: number
          location_id: string
          met_at: string
          met_year: number
          other_player_id: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          location_id: string
          met_at?: string
          met_year: number
          other_player_id: string
          player_id: string
        }
        Update: {
          id?: number
          location_id?: string
          met_at?: string
          met_year?: number
          other_player_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_encounters_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_encounters_other_player_id_fkey"
            columns: ["other_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_encounters_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_furniture: {
        Row: {
          created_at: string
          id: string
          item_id: string
          player_id: string
          stored: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          player_id: string
          stored?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          player_id?: string
          stored?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "player_furniture_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "furniture_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_furniture_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_goal: {
        Row: {
          ambition: string
          chosen_at: string
          claimed: string[]
          player_id: string
        }
        ComputedFields: never
        Insert: {
          ambition: string
          chosen_at?: string
          claimed?: string[]
          player_id: string
        }
        Update: {
          ambition?: string
          chosen_at?: string
          claimed?: string[]
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_goal_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_home_style: {
        Row: {
          player_id: string
          tile_color: string | null
          updated_at: string
          wall_color: string | null
        }
        ComputedFields: never
        Insert: {
          player_id: string
          tile_color?: string | null
          updated_at?: string
          wall_color?: string | null
        }
        Update: {
          player_id?: string
          tile_color?: string | null
          updated_at?: string
          wall_color?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_home_style_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_homes: {
        Row: {
          created_at: string
          floors_unlocked: number
          free_reason: string | null
          house_id: string
          id: string
          interior_size: number
          is_primary: boolean
          player_id: string
          rent_paid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          floors_unlocked?: number
          free_reason?: string | null
          house_id: string
          id?: string
          interior_size?: number
          is_primary?: boolean
          player_id: string
          rent_paid_until?: string | null
        }
        Update: {
          created_at?: string
          floors_unlocked?: number
          free_reason?: string | null
          house_id?: string
          id?: string
          interior_size?: number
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
      player_household: {
        Row: {
          auto_pay: boolean
          last_help: string | null
          player_id: string
        }
        ComputedFields: never
        Insert: {
          auto_pay?: boolean
          last_help?: string | null
          player_id: string
        }
        Update: {
          auto_pay?: boolean
          last_help?: string | null
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_household_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_job_shifts: {
        Row: {
          ended_at: string | null
          home_location_id: string | null
          id: string
          job_code: string
          payout: number
          player_id: string
          scene_count: number
          scheduled_end_at: string
          seconds_worked: number
          started_at: string
          status: string
          work_date: string
          workplace_location_id: string | null
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          home_location_id?: string | null
          id?: string
          job_code: string
          payout?: number
          player_id: string
          scene_count?: number
          scheduled_end_at: string
          seconds_worked?: number
          started_at?: string
          status?: string
          work_date: string
          workplace_location_id?: string | null
        }
        Update: {
          ended_at?: string | null
          home_location_id?: string | null
          id?: string
          job_code?: string
          payout?: number
          player_id?: string
          scene_count?: number
          scheduled_end_at?: string
          seconds_worked?: number
          started_at?: string
          status?: string
          work_date?: string
          workplace_location_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_job_shifts_home_location_id_fkey"
            columns: ["home_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_job_shifts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_job_shifts_workplace_location_id_fkey"
            columns: ["workplace_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_jobs: {
        Row: {
          active: boolean
          base_pay: number
          city_id: string
          hired_at: string
          job_code: string
          job_title: string
          last_worked_on: string | null
          player_id: string
          skipped_on: string | null
          workplace_location_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          base_pay: number
          city_id?: string
          hired_at?: string
          job_code: string
          job_title: string
          last_worked_on?: string | null
          player_id: string
          skipped_on?: string | null
          workplace_location_id?: string | null
        }
        Update: {
          active?: boolean
          base_pay?: number
          city_id?: string
          hired_at?: string
          job_code?: string
          job_title?: string
          last_worked_on?: string | null
          player_id?: string
          skipped_on?: string | null
          workplace_location_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_jobs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_jobs_workplace_location_id_fkey"
            columns: ["workplace_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_last_seen: {
        Row: {
          city: string
          in_home: boolean
          interior: string | null
          updated_at: string
          user_id: string
          x: number
          z: number
        }
        ComputedFields: never
        Insert: {
          city?: string
          in_home?: boolean
          interior?: string | null
          updated_at?: string
          user_id: string
          x: number
          z: number
        }
        Update: {
          city?: string
          in_home?: boolean
          interior?: string | null
          updated_at?: string
          user_id?: string
          x?: number
          z?: number
        }
        Relationships: []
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
        ComputedFields: never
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
      player_location_visits: {
        Row: {
          id: number
          location_id: string
          player_id: string
          visited_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          location_id: string
          player_id: string
          visited_at?: string
        }
        Update: {
          id?: number
          location_id?: string
          player_id?: string
          visited_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_location_visits_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_location_visits_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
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
        ComputedFields: never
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
          online: boolean
          player_id: string
          session_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          last_seen_at?: string
          location_id?: string | null
          online?: boolean
          player_id: string
          session_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          last_seen_at?: string
          location_id?: string | null
          online?: boolean
          player_id?: string
          session_id?: string
          updated_at?: string
          user_id?: string | null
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
      player_relationships: {
        Row: {
          affinity: number
          created_at: string
          id: string
          kind: string
          last_hangout: string | null
          requester: string
          status: string
          updated_at: string
          user_high: string
          user_low: string
        }
        ComputedFields: never
        Insert: {
          affinity?: number
          created_at?: string
          id?: string
          kind: string
          last_hangout?: string | null
          requester: string
          status?: string
          updated_at?: string
          user_high: string
          user_low: string
        }
        Update: {
          affinity?: number
          created_at?: string
          id?: string
          kind?: string
          last_hangout?: string | null
          requester?: string
          status?: string
          updated_at?: string
          user_high?: string
          user_low?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_relationships_requester_fkey"
            columns: ["requester"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_relationships_user_high_fkey"
            columns: ["user_high"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_relationships_user_low_fkey"
            columns: ["user_low"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_savings: {
        Row: {
          accrued_at: string
          balance: number
          player_id: string
        }
        ComputedFields: never
        Insert: {
          accrued_at?: string
          balance?: number
          player_id: string
        }
        Update: {
          accrued_at?: string
          balance?: number
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_savings_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_skills: {
        Row: {
          player_id: string
          skill: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          player_id: string
          skill: string
          xp?: number
        }
        Update: {
          player_id?: string
          skill?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_skills_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_staff: {
        Row: {
          hired_on: string
          id: string
          paid_through: string
          player_id: string
          staff_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          hired_on?: string
          id?: string
          paid_through?: string
          player_id: string
          staff_id: string
          status?: string
        }
        Update: {
          hired_on?: string
          id?: string
          paid_through?: string
          player_id?: string
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_staff_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_staff_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      player_wardrobe: {
        Row: {
          acquired_at: string
          item_id: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          item_id: string
          player_id: string
        }
        Update: {
          acquired_at?: string
          item_id?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_wardrobe_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "clothing_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_wardrobe_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_yard: {
        Row: {
          dishes_at: string | null
          garden_at: string | null
          pet_adopted_at: string | null
          pet_fed_at: string | null
          pet_kind: string | null
          pet_name: string | null
          pet_played_at: string | null
          player_id: string
        }
        ComputedFields: never
        Insert: {
          dishes_at?: string | null
          garden_at?: string | null
          pet_adopted_at?: string | null
          pet_fed_at?: string | null
          pet_kind?: string | null
          pet_name?: string | null
          pet_played_at?: string | null
          player_id: string
        }
        Update: {
          dishes_at?: string | null
          garden_at?: string | null
          pet_adopted_at?: string | null
          pet_fed_at?: string | null
          pet_kind?: string | null
          pet_name?: string | null
          pet_played_at?: string | null
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_yard_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_year_wraps: {
        Row: {
          generated_at: string
          id: string
          payload: NonNullable<Json>
          player_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          generated_at?: string
          id?: string
          payload?: NonNullable<Json>
          player_id: string
          year: number
        }
        Update: {
          generated_at?: string
          id?: string
          payload?: NonNullable<Json>
          player_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_year_wraps_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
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
          build_style: string | null
          clout_points: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          face_style: string | null
          gender: string
          hair_color: string
          hair_style: string
          health: number
          heat_index: number
          hunger: number
          id: string
          is_admin: boolean
          is_banned: boolean
          is_frozen: boolean
          level: number
          xp_percent: number
          jail_return_location_id: string | null
          jail_until: string | null
          laptop_item_id: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          pants_color: string | null
          phone_model: string
          shirt_color: string
          shoe_color: string | null
          skill_corporate: number
          skill_hustle: number
          skill_street: number
          skill_tech: number
          skin_tone: string
          state_of_origin: string
          status_note: string
          style_rating: number
          title: string | null
          updated_at: string
          user_id: string
          username: string
          vehicle_item_id: string | null
          wanted_level: number
          worn: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          avatar: string
          background?: string
          balance?: number
          build_style?: string | null
          clout_points?: number
          created_at?: string
          date_of_birth: string
          display_name: string
          efcc_risk?: number
          energy?: number
          face_style?: string | null
          gender: string
          hair_color?: string
          hair_style?: string
          health?: number
          heat_index?: number
          hunger?: number
          id?: string
          is_admin?: boolean
          is_banned?: boolean
          is_frozen?: boolean
          level?: number
          xp_percent?: number
          jail_return_location_id?: string | null
          jail_until?: string | null
          laptop_item_id?: string | null
          location_id: string
          muted_until?: string | null
          neighborhood?: string
          outfit_style?: string
          pants_color?: string | null
          phone_model?: string
          shirt_color?: string
          shoe_color?: string | null
          skill_corporate?: number
          skill_hustle?: number
          skill_street?: number
          skill_tech?: number
          skin_tone?: string
          state_of_origin?: string
          status_note?: string
          style_rating?: number
          title?: string | null
          updated_at?: string
          user_id: string
          username: string
          vehicle_item_id?: string | null
          wanted_level?: number
          worn?: NonNullable<Json>
        }
        Update: {
          avatar?: string
          background?: string
          balance?: number
          build_style?: string | null
          clout_points?: number
          created_at?: string
          date_of_birth?: string
          display_name?: string
          efcc_risk?: number
          energy?: number
          face_style?: string | null
          gender?: string
          hair_color?: string
          hair_style?: string
          health?: number
          heat_index?: number
          hunger?: number
          id?: string
          is_admin?: boolean
          is_banned?: boolean
          is_frozen?: boolean
          jail_return_location_id?: string | null
          jail_until?: string | null
          laptop_item_id?: string | null
          location_id?: string
          muted_until?: string | null
          neighborhood?: string
          outfit_style?: string
          pants_color?: string | null
          phone_model?: string
          shirt_color?: string
          shoe_color?: string | null
          skill_corporate?: number
          skill_hustle?: number
          skill_street?: number
          skill_tech?: number
          skin_tone?: string
          state_of_origin?: string
          status_note?: string
          style_rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
          username?: string
          vehicle_item_id?: string | null
          wanted_level?: number
          worn?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "players_jail_return_location_id_fkey"
            columns: ["jail_return_location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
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
        ComputedFields: never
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
      polling_units: {
        Row: {
          id: number
          name: string
          slug: string
          ward: string
        }
        ComputedFields: never
        Insert: {
          id: number
          name: string
          slug: string
          ward: string
        }
        Update: {
          id?: number
          name?: string
          slug?: string
          ward?: string
        }
        Relationships: []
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
        ComputedFields: never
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
      rp_cases: {
        Row: {
          appeal_reason: string | null
          appeal_state: string | null
          appealed_at: string | null
          case_no: string | null
          category: string | null
          court_room: string | null
          court_state: string | null
          created_at: string
          defendant: string
          description: string | null
          evidence: NonNullable<Json>
          fine: number
          hearing_at: string | null
          id: string
          jail_minutes: number
          judge: string | null
          judgment: string | null
          kind: string
          lawyer: string | null
          officer: string | null
          plaintiff: string | null
          proceedings: NonNullable<Json>
          prosecutor: string | null
          ruled_at: string | null
          status: string
          summoned_at: string | null
          title: string
          verdict: string | null
          witnesses: string[]
        }
        ComputedFields: never
        Insert: {
          appeal_reason?: string | null
          appeal_state?: string | null
          appealed_at?: string | null
          case_no?: string | null
          category?: string | null
          court_room?: string | null
          court_state?: string | null
          created_at?: string
          defendant: string
          description?: string | null
          evidence?: NonNullable<Json>
          fine?: number
          hearing_at?: string | null
          id?: string
          jail_minutes?: number
          judge?: string | null
          judgment?: string | null
          kind: string
          lawyer?: string | null
          officer?: string | null
          plaintiff?: string | null
          proceedings?: NonNullable<Json>
          prosecutor?: string | null
          ruled_at?: string | null
          status?: string
          summoned_at?: string | null
          title: string
          verdict?: string | null
          witnesses?: string[]
        }
        Update: {
          appeal_reason?: string | null
          appeal_state?: string | null
          appealed_at?: string | null
          case_no?: string | null
          category?: string | null
          court_room?: string | null
          court_state?: string | null
          created_at?: string
          defendant?: string
          description?: string | null
          evidence?: NonNullable<Json>
          fine?: number
          hearing_at?: string | null
          id?: string
          jail_minutes?: number
          judge?: string | null
          judgment?: string | null
          kind?: string
          lawyer?: string | null
          officer?: string | null
          plaintiff?: string | null
          proceedings?: NonNullable<Json>
          prosecutor?: string | null
          ruled_at?: string | null
          status?: string
          summoned_at?: string | null
          title?: string
          verdict?: string | null
          witnesses?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "rp_cases_defendant_fkey"
            columns: ["defendant"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_cases_judge_fkey"
            columns: ["judge"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_cases_lawyer_fkey"
            columns: ["lawyer"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_cases_officer_fkey"
            columns: ["officer"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_cases_plaintiff_fkey"
            columns: ["plaintiff"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_cases_prosecutor_fkey"
            columns: ["prosecutor"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_cooldown: {
        Row: {
          key: string
          player_id: string
          until: string
        }
        ComputedFields: never
        Insert: {
          key: string
          player_id: string
          until: string
        }
        Update: {
          key?: string
          player_id?: string
          until?: string
        }
        Relationships: []
      }
      rp_crimes: {
        Row: {
          descr: string
          efcc: number
          fine: number
          icon: string
          jail: number
          kind: string
          label: string
          need_license: string | null
          reward_max: number
          reward_min: number
          risk: number
          wanted: number
        }
        ComputedFields: never
        Insert: {
          descr: string
          efcc?: number
          fine: number
          icon: string
          jail: number
          kind: string
          label: string
          need_license?: string | null
          reward_max: number
          reward_min: number
          risk: number
          wanted: number
        }
        Update: {
          descr?: string
          efcc?: number
          fine?: number
          icon?: string
          jail?: number
          kind?: string
          label?: string
          need_license?: string | null
          reward_max?: number
          reward_min?: number
          risk?: number
          wanted?: number
        }
        Relationships: []
      }
      rp_duels: {
        Row: {
          challenger: string
          created_at: string
          id: string
          log: string | null
          opponent: string
          stake: number
          status: string
          winner: string | null
        }
        ComputedFields: never
        Insert: {
          challenger: string
          created_at?: string
          id?: string
          log?: string | null
          opponent: string
          stake?: number
          status?: string
          winner?: string | null
        }
        Update: {
          challenger?: string
          created_at?: string
          id?: string
          log?: string | null
          opponent?: string
          stake?: number
          status?: string
          winner?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rp_duels_challenger_fkey"
            columns: ["challenger"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_duels_opponent_fkey"
            columns: ["opponent"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_love: {
        Row: {
          a: string
          affection: number
          b: string
          id: string
          since: string
          status: string
        }
        ComputedFields: never
        Insert: {
          a: string
          affection?: number
          b: string
          id?: string
          since?: string
          status?: string
        }
        Update: {
          a?: string
          affection?: number
          b?: string
          id?: string
          since?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "rp_love_a_fkey"
            columns: ["a"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_love_b_fkey"
            columns: ["b"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_love_req: {
        Row: {
          created_at: string
          from_id: string
          id: string
          kind: string
          status: string
          to_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_id: string
          id?: string
          kind: string
          status?: string
          to_id: string
        }
        Update: {
          created_at?: string
          from_id?: string
          id?: string
          kind?: string
          status?: string
          to_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rp_love_req_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rp_love_req_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_notify: {
        Row: {
          body: string
          created_at: string
          id: number
          player_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: number
          player_id: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: number
          player_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "rp_notify_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_profile: {
        Row: {
          community_points: number
          created_at: string
          insured_until: string | null
          licenses: string[]
          national_id: string | null
          player_id: string
          school_level: number
          school_points: number
          wanted_touched: string
        }
        ComputedFields: never
        Insert: {
          community_points?: number
          created_at?: string
          insured_until?: string | null
          licenses?: string[]
          national_id?: string | null
          player_id: string
          school_level?: number
          school_points?: number
          wanted_touched?: string
        }
        Update: {
          community_points?: number
          created_at?: string
          insured_until?: string | null
          licenses?: string[]
          national_id?: string | null
          player_id?: string
          school_level?: number
          school_points?: number
          wanted_touched?: string
        }
        Relationships: [
          {
            foreignKeyName: "rp_profile_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      rp_role_defs: {
        Row: {
          min_points: number | null
          rank_level: number
          role: string
          salary: number
          title: string
        }
        ComputedFields: never
        Insert: {
          min_points?: number | null
          rank_level: number
          role: string
          salary: number
          title: string
        }
        Update: {
          min_points?: number | null
          rank_level?: number
          role?: string
          salary?: number
          title?: string
        }
        Relationships: []
      }
      rp_roles: {
        Row: {
          last_salary: string
          player_id: string
          points: number
          rank_level: number
          role: string
          since: string
        }
        ComputedFields: never
        Insert: {
          last_salary?: string
          player_id: string
          points?: number
          rank_level?: number
          role: string
          since?: string
        }
        Update: {
          last_salary?: string
          player_id?: string
          points?: number
          rank_level?: number
          role?: string
          since?: string
        }
        Relationships: [
          {
            foreignKeyName: "rp_roles_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      server_limits: {
        Row: {
          capacity: number
          id: number
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          id?: number
        }
        Update: {
          capacity?: number
          id?: number
        }
        Relationships: []
      }
      server_queue: {
        Row: {
          joined_at: string
          last_seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          last_seen_at?: string
          user_id: string
        }
        Update: {
          joined_at?: string
          last_seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      server_slots: {
        Row: {
          joined_at: string
          last_seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          last_seen_at?: string
          user_id: string
        }
        Update: {
          joined_at?: string
          last_seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      social_post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string | null
          user_id: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string | null
          username: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string | null
          user_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_post_reposts: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_post_reposts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      social_posts: {
        Row: {
          avatar_url: string | null
          clout_points: number
          content: string
          created_at: string
          id: string
          likes_count: number
          reposts_count: number
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          clout_points?: number
          content: string
          created_at?: string
          id?: string
          likes_count?: number
          reposts_count?: number
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          clout_points?: number
          content?: string
          created_at?: string
          id?: string
          likes_count?: number
          reposts_count?: number
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      stadium_bets: {
        Row: {
          created_at: string
          id: string
          match_id: string
          odds: number
          payout: number | null
          pick: string
          player_id: string
          stake: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          odds: number
          payout?: number | null
          pick: string
          player_id: string
          stake: number
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          odds?: number
          payout?: number | null
          pick?: string
          player_id?: string
          stake?: number
        }
        Relationships: [
          {
            foreignKeyName: "stadium_bets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "stadium_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stadium_bets_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      stadium_matches: {
        Row: {
          ag: number | null
          away: string
          cheer_away: number
          cheer_home: number
          created_at: string
          duration_s: number
          goals: NonNullable<Json>
          hg: number | null
          home: string
          id: string
          kickoff: string
          odds_away: number
          odds_draw: number
          odds_home: number
          res_ag: number | null
          res_hg: number | null
          seed: number
          status: string
          ticket_price: number
        }
        ComputedFields: never
        Insert: {
          ag?: number | null
          away: string
          cheer_away?: number
          cheer_home?: number
          created_at?: string
          duration_s?: number
          goals?: NonNullable<Json>
          hg?: number | null
          home: string
          id?: string
          kickoff: string
          odds_away: number
          odds_draw: number
          odds_home: number
          res_ag?: number | null
          res_hg?: number | null
          seed?: number
          status?: string
          ticket_price?: number
        }
        Update: {
          ag?: number | null
          away?: string
          cheer_away?: number
          cheer_home?: number
          created_at?: string
          duration_s?: number
          goals?: NonNullable<Json>
          hg?: number | null
          home?: string
          id?: string
          kickoff?: string
          odds_away?: number
          odds_draw?: number
          odds_home?: number
          res_ag?: number | null
          res_hg?: number | null
          seed?: number
          status?: string
          ticket_price?: number
        }
        Relationships: []
      }
      stadium_tickets: {
        Row: {
          created_at: string
          id: string
          match_id: string
          player_id: string
          price: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          player_id: string
          price: number
          tier?: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          player_id?: string
          price?: number
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "stadium_tickets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "stadium_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stadium_tickets_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_catalog: {
        Row: {
          bio: string
          daily_wage: number
          enabled: boolean
          gender: string
          id: string
          name: string
          role: string
          skill: number
        }
        ComputedFields: never
        Insert: {
          bio?: string
          daily_wage: number
          enabled?: boolean
          gender?: string
          id: string
          name: string
          role: string
          skill?: number
        }
        Update: {
          bio?: string
          daily_wage?: number
          enabled?: boolean
          gender?: string
          id?: string
          name?: string
          role?: string
          skill?: number
        }
        Relationships: []
      }
      street_deliveries: {
        Row: {
          last_paid_at: string
          player_id: string
          total_done: number
        }
        ComputedFields: never
        Insert: {
          last_paid_at?: string
          player_id: string
          total_done?: number
        }
        Update: {
          last_paid_at?: string
          player_id?: string
          total_done?: number
        }
        Relationships: [
          {
            foreignKeyName: "street_deliveries_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      trades: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          inventory_id: string | null
          item_id: string
          price: number
          resolved_at: string | null
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          inventory_id?: string | null
          item_id: string
          price: number
          resolved_at?: string | null
          seller_id: string
          status?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          inventory_id?: string | null
          item_id?: string
          price?: number
          resolved_at?: string | null
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "trades_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "user_inventory"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          receiver_id: string | null
          sender_id: string | null
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          receiver_id?: string | null
          sender_id?: string | null
          transaction_type?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          receiver_id?: string | null
          sender_id?: string | null
          transaction_type?: string
        }
        Relationships: []
      }
      unit_interiors: {
        Row: {
          area: string
          building_code: string
          mode: string | null
          owner_player_id: string | null
          rent_until: string | null
          slot: number
        }
        ComputedFields: never
        Insert: {
          area: string
          building_code: string
          mode?: string | null
          owner_player_id?: string | null
          rent_until?: string | null
          slot: number
        }
        Update: {
          area?: string
          building_code?: string
          mode?: string | null
          owner_player_id?: string | null
          rent_until?: string | null
          slot?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_interiors_owner_player_id_fkey"
            columns: ["owner_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_invites: {
        Row: {
          building_code: string
          expires_at: string
          guest_player_id: string
          slot: number
        }
        ComputedFields: never
        Insert: {
          building_code: string
          expires_at?: string
          guest_player_id: string
          slot: number
        }
        Update: {
          building_code?: string
          expires_at?: string
          guest_player_id?: string
          slot?: number
        }
        Relationships: [
          {
            foreignKeyName: "unit_invites_guest_player_id_fkey"
            columns: ["guest_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      unit_knocks: {
        Row: {
          building_code: string
          created_at: string
          id: string
          slot: number
          status: string
          visitor_id: string
          visitor_name: string
        }
        ComputedFields: never
        Insert: {
          building_code: string
          created_at?: string
          id?: string
          slot: number
          status?: string
          visitor_id: string
          visitor_name: string
        }
        Update: {
          building_code?: string
          created_at?: string
          id?: string
          slot?: number
          status?: string
          visitor_id?: string
          visitor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_knocks_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      university_majors: {
        Row: {
          code: string
          degree: string
          name: string
          passage: string
          perk: string
          questions: NonNullable<Json>
          tuition: number
        }
        ComputedFields: never
        Insert: {
          code: string
          degree: string
          name: string
          passage: string
          perk: string
          questions: NonNullable<Json>
          tuition: number
        }
        Update: {
          code?: string
          degree?: string
          name?: string
          passage?: string
          perk?: string
          questions?: NonNullable<Json>
          tuition?: number
        }
        Relationships: []
      }
      university_results: {
        Row: {
          correct: number
          created_at: string
          grade: string
          id: string
          passed: boolean
          percent: number
          player_id: string
          points: number
          semester: number
          studied: boolean
        }
        ComputedFields: never
        Insert: {
          correct: number
          created_at?: string
          grade: string
          id?: string
          passed: boolean
          percent: number
          player_id: string
          points: number
          semester: number
          studied?: boolean
        }
        Update: {
          correct?: number
          created_at?: string
          grade?: string
          id?: string
          passed?: boolean
          percent?: number
          player_id?: string
          points?: number
          semester?: number
          studied?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "university_results_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      university_students: {
        Row: {
          attended: number[]
          cgpa: number | null
          created_at: string
          cycle_start: string | null
          degree_class: string | null
          exam_taken: boolean
          graduated_at: string | null
          major: string | null
          matric_number: string | null
          player_id: string
          semester: number
          status: string
          studied: boolean
          tuition_paid: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attended?: number[]
          cgpa?: number | null
          created_at?: string
          cycle_start?: string | null
          degree_class?: string | null
          exam_taken?: boolean
          graduated_at?: string | null
          major?: string | null
          matric_number?: string | null
          player_id: string
          semester?: number
          status?: string
          studied?: boolean
          tuition_paid?: boolean
          updated_at?: string
        }
        Update: {
          attended?: number[]
          cgpa?: number | null
          created_at?: string
          cycle_start?: string | null
          degree_class?: string | null
          exam_taken?: boolean
          graduated_at?: string | null
          major?: string | null
          matric_number?: string | null
          player_id?: string
          semester?: number
          status?: string
          studied?: boolean
          tuition_paid?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_students_major_fkey"
            columns: ["major"]
            isOneToOne: false
            referencedRelation: "university_majors"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "university_students_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          progress: number
          unlocked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          progress?: number
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          achievement_id?: string
          progress?: number
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_furniture: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_name: string
          placed_x: number
          placed_y: number
          rotation: number
          stat_bonus: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_name: string
          placed_x?: number
          placed_y?: number
          rotation?: number
          stat_bonus?: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_name?: string
          placed_x?: number
          placed_y?: number
          rotation?: number
          stat_bonus?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      user_inventory: {
        Row: {
          acquired_at: string
          id: string
          is_equipped: boolean
          item_id: string
          item_type: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          id?: string
          is_equipped?: boolean
          item_id: string
          item_type: string
          quantity?: number
          user_id: string
        }
        Update: {
          acquired_at?: string
          id?: string
          is_equipped?: boolean
          item_id?: string
          item_type?: string
          quantity?: number
          user_id?: string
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
        ComputedFields: never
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
      user_stats: {
        Row: {
          bladder: number
          energy: number
          fun: number
          generator_on: boolean
          health: number
          hunger: number
          hygiene: number
          stamina: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bladder?: number
          energy?: number
          fun?: number
          generator_on?: boolean
          health?: number
          hunger?: number
          hygiene?: number
          stamina?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bladder?: number
          energy?: number
          fun?: number
          generator_on?: boolean
          health?: number
          hunger?: number
          hygiene?: number
          stamina?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      venue_services: {
        Row: {
          cooldown_s: number
          cost: number
          descr: string
          energy: number
          fun: number
          game: boolean
          health: number
          hunger: number
          hygiene: number
          icon: string
          min_level: number
          name: string
          reward_max: number
          reward_min: number
          sid: string
          skill: string | null
          skill_xp: number
          slug: string
          social: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          cooldown_s?: number
          cost?: number
          descr?: string
          energy?: number
          fun?: number
          game?: boolean
          health?: number
          hunger?: number
          hygiene?: number
          icon?: string
          min_level?: number
          name: string
          reward_max?: number
          reward_min?: number
          sid: string
          skill?: string | null
          skill_xp?: number
          slug: string
          social?: number
          sort?: number
        }
        Update: {
          cooldown_s?: number
          cost?: number
          descr?: string
          energy?: number
          fun?: number
          game?: boolean
          health?: number
          hunger?: number
          hygiene?: number
          icon?: string
          min_level?: number
          name?: string
          reward_max?: number
          reward_min?: number
          sid?: string
          skill?: string | null
          skill_xp?: number
          slug?: string
          social?: number
          sort?: number
        }
        Relationships: []
      }
      venue_ticket_types: {
        Row: {
          name: string
          price: number
          slug: string
          valid_minutes: number
        }
        ComputedFields: never
        Insert: {
          name: string
          price: number
          slug: string
          valid_minutes?: number
        }
        Update: {
          name?: string
          price?: number
          slug?: string
          valid_minutes?: number
        }
        Relationships: []
      }
      venue_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          player_id: string
          price: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          player_id: string
          price: number
          slug: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          player_id?: string
          price?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_tickets_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_tickets_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "venue_ticket_types"
            referencedColumns: ["slug"]
          },
        ]
      }
      virtual_store_orders: {
        Row: {
          created_at: string
          game_naira: number
          id: string
          pack_id: string
          payment_mode: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_naira: number
          id?: string
          pack_id: string
          payment_mode?: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_naira?: number
          id?: string
          pack_id?: string
          payment_mode?: string
          user_id?: string
        }
        Relationships: []
      }
      voter_regs: {
        Row: {
          player_id: string
          registered_at: string
          unit_id: number
          voter_no: string
        }
        ComputedFields: never
        Insert: {
          player_id: string
          registered_at?: string
          unit_id: number
          voter_no: string
        }
        Update: {
          player_id?: string
          registered_at?: string
          unit_id?: number
          voter_no?: string
        }
        Relationships: [
          {
            foreignKeyName: "voter_regs_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voter_regs_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "polling_units"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _air_audit: {
        Args: { _a: string; _d: string; _pid: string }
        Returns: undefined
      }
      _air_mgr: { Args: { _min: number; _pid: string }; Returns: boolean }
      _air_mult: { Args: { _class: string }; Returns: number }
      _announce: {
        Args: { _body: string; _pid: string; _title: string }
        Returns: undefined
      }
      _auction_player: {
        Args: Record<PropertyKey, never>
        Returns: {
          pid: string
          uid: string
        }[]
      }
      _can_handle_dept: {
        Args: { _dept: string; _pid: string }
        Returns: boolean
      }
      _can_set_economy: { Args: { _pid: string }; Returns: boolean }
      _ce_admin: { Args: Record<PropertyKey, never>; Returns: string }
      _child_json: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["player_children"]["Row"],
            Database["public"]["Tables"]["player_children"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      _club_hype: {
        Args: {
          _amount: number
          _item: string
          _kind: string
          _me: string
          _slug: string
          _target: string
          _tier: number
          _x: number
          _z: number
        }
        Returns: undefined
      }
      _company_of: { Args: { _pid: string }; Returns: string }
      _court_log: {
        Args: { _act: string; _id: string; _text: string; _who: string }
        Returns: undefined
      }
      _court_note: {
        Args: { _body: string; _pid: string; _title: string }
        Returns: undefined
      }
      _credit: {
        Args: {
          _amount: number
          _kind: string
          _meta: Json
          _pid: string
          _uid: string
        }
        Returns: undefined
      }
      _dept_office: { Args: { _dept: string }; Returns: string }
      _dm_need_sim: { Args: { _pid: string }; Returns: undefined }
      _dm_num: { Args: { _pid: string }; Returns: string }
      _dm_online: { Args: { _pid: string }; Returns: boolean }
      _ec_official: { Args: { _pid: string }; Returns: boolean }
      _election_auto: { Args: Record<PropertyKey, never>; Returns: undefined }
      _election_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      _fac_need: { Args: { _f: string; _pid: string }; Returns: undefined }
      _fac_rank: { Args: { _f: string; _pid: string }; Returns: number }
      _fac_title: { Args: { _f: string; _pid: string }; Returns: string }
      _goal_miles: { Args: { _a: string; _pid: string }; Returns: Json }
      _gov_audit: {
        Args: { _action: string; _actor: string; _detail?: Json; _ref?: string }
        Returns: undefined
      }
      _gov_audit_reader: { Args: { _pid: string }; Returns: boolean }
      _gov_avail: { Args: { _m: string }; Returns: number }
      _gov_budget_enact: {
        Args: { _c: string; _vacant: boolean }
        Returns: undefined
      }
      _gov_deny: {
        Args: { _action: string; _actor: string; _why: string }
        Returns: Json
      }
      _gov_doc: {
        Args: {
          _body: string
          _by: string
          _kind: string
          _public: boolean
          _title: string
          _to: string
        }
        Returns: string
      }
      _gov_em_auth: { Args: { _pid: string }; Returns: boolean }
      _gov_empno: { Args: Record<PropertyKey, never>; Returns: string }
      _gov_exec: { Args: { _pid: string }; Returns: boolean }
      _gov_investigator: { Args: { _pid: string }; Returns: boolean }
      _gov_may: { Args: { _m: string; _pid: string }; Returns: boolean }
      _gov_min: { Args: { _m: string; _pid: string }; Returns: boolean }
      _gov_motion_close: {
        Args: { _by: string; _t: string }
        Returns: undefined
      }
      _gov_note: {
        Args: { _b: string; _pid: string; _t: string }
        Returns: undefined
      }
      _gov_official: { Args: { _pid: string }; Returns: boolean }
      _gov_ok: {
        Args: { _action: string; _me: string; _reg: boolean }
        Returns: boolean
      }
      _gov_ref: { Args: { _p: string }; Returns: string }
      _gov_spend: {
        Args: {
          _actor: string
          _amt: number
          _from_reserved?: boolean
          _kind: string
          _ministry: string
          _note: string
          _project: string
          _to: string
        }
        Returns: string
      }
      _gov_staff: { Args: { _pid: string }; Returns: boolean }
      _h_admin: { Args: { _pid: string }; Returns: boolean }
      _h_autoreg: { Args: { _by: string; _pid: string }; Returns: string }
      _h_clin: { Args: { _pid: string }; Returns: boolean }
      _h_has: { Args: { _codes: string[]; _pid: string }; Returns: boolean }
      _h_here: { Args: { _pid: string }; Returns: undefined }
      _h_hire: { Args: { _pid: string; _pos: string }; Returns: undefined }
      _h_inv: {
        Args: {
          _adm?: string
          _amb?: string
          _amt: number
          _by: string
          _kind: string
          _label: string
          _order?: string
          _pat: string
          _rx?: string
          _visit?: string
        }
        Returns: string
      }
      _h_md: { Args: { _pid: string }; Returns: boolean }
      _h_name: { Args: { _pid: string }; Returns: string }
      _h_owed: { Args: { _pid: string }; Returns: number }
      _h_paid: { Args: { _col: string; _id: string }; Returns: boolean }
      _h_points: { Args: { _n: number; _pid: string }; Returns: undefined }
      _h_pos: { Args: { _pid: string }; Returns: string }
      _h_reg: { Args: { _pid: string }; Returns: string }
      _has_staff: { Args: { _role: string; me: string }; Returns: boolean }
      _home_score: { Args: { _pid: string }; Returns: Json }
      _home_zone: { Args: { _cat: string; _id: string }; Returns: string }
      _household_tick: {
        Args: { force?: boolean; me: string }
        Returns: undefined
      }
      _is_admin_pid: { Args: { _pid: string }; Returns: boolean }
      _is_game_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      _lagos_today: { Args: Record<PropertyKey, never>; Returns: string }
      _match_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      _mins_left: { Args: { _at: string; _cool: string }; Returns: number }
      _mk_at: { Args: { _pid: string }; Returns: undefined }
      _mk_expire: { Args: Record<PropertyKey, never>; Returns: undefined }
      _mk_give: {
        Args: {
          _g: Omit<
            Database["public"]["Tables"]["mk_goods"]["Row"],
            Database["public"]["Tables"]["mk_goods"]["ComputedFields"]
          >
          _pid: string
          _qty: number
        }
        Returns: string
      }
      _mk_log: {
        Args: { _amt: number; _kind: string; _note: string; _pid: string }
        Returns: undefined
      }
      _mk_mgr: { Args: { _pid: string }; Returns: boolean }
      _mk_orders_roll: { Args: Record<PropertyKey, never>; Returns: undefined }
      _mk_permit: { Args: { _kind: string; _pid: string }; Returns: boolean }
      _mk_profile_add: {
        Args: { _pid: string; _rep: number; _xp: number }
        Returns: undefined
      }
      _mk_reg_of: { Args: { _pid: string }; Returns: string }
      _mk_same: { Args: { _pid: string; _reg: string }; Returns: undefined }
      _mk_tick: { Args: { _id: string }; Returns: undefined }
      _nc_lounge_vip: { Args: { _me: string }; Returns: boolean }
      _nc_my_ticket: { Args: { _me: string }; Returns: Json }
      _nc_open: { Args: Record<PropertyKey, never>; Returns: boolean }
      _need_kind: {
        Args: { _kinds: string[]; _what: string }
        Returns: undefined
      }
      _newcomer_steps: { Args: { me: string }; Returns: Json }
      _notify: {
        Args: { _body: string; _pid: string; _title: string }
        Returns: undefined
      }
      _office: { Args: { _office: string; _pid: string }; Returns: boolean }
      _party_of: { Args: { _pid: string }; Returns: string }
      _party_role: { Args: { _pid: string }; Returns: string }
      _pd_floor_min: { Args: { _floor: number }; Returns: number }
      _pd_rank: { Args: { _pid: string }; Returns: number }
      _player_at: {
        Args: { _slug: string }
        Returns: {
          pid: string
          uid: string
        }[]
      }
      _role_of: { Args: { _pid: string; _role: string }; Returns: number }
      _rp_active: { Args: { _key: string }; Returns: boolean }
      _rp_apply_verdict: {
        Args: {
          _fine: number
          _id: string
          _jail: number
          _judge: string
          _verdict: string
        }
        Returns: undefined
      }
      _rp_cd: {
        Args: { _key: string; _pid: string; _secs: number }
        Returns: undefined
      }
      _rp_credit: { Args: { _amt: number; _pid: string }; Returns: undefined }
      _rp_free: { Args: { _pid: string }; Returns: undefined }
      _rp_hurt: { Args: { _dmg: number; _pid: string }; Returns: undefined }
      _rp_me: { Args: Record<PropertyKey, never>; Returns: string }
      _rp_need_at: {
        Args: { _pid: string; _slug: string; _what: string }
        Returns: undefined
      }
      _rp_pay_treasury: {
        Args: { _amt: number; _kind: string; _pid: string }
        Returns: undefined
      }
      _rp_pname: { Args: { _pid: string }; Returns: string }
      _rp_points: { Args: { _n: number; _pid: string }; Returns: undefined }
      _rp_policy: { Args: { _def: number; _key: string }; Returns: number }
      _rp_prof: { Args: { _pid: string }; Returns: undefined }
      _rp_slug: { Args: { _pid: string }; Returns: string }
      _rp_wanted: { Args: { _delta: number; _pid: string }; Returns: undefined }
      _savings_accrue: { Args: { _pid: string }; Returns: number }
      _skill_lvl: { Args: { _xp: number }; Returns: number }
      _tax_collect: {
        Args: { _amt: number; _kind: string }
        Returns: undefined
      }
      _top_title: { Args: { _pid: string }; Returns: string }
      _tre_take: { Args: { _amt: number }; Returns: number }
      _treasury_add: { Args: { _amt: number }; Returns: undefined }
      _uni_pay: {
        Args: {
          _amount: number
          _kind: string
          _meta: Json
          _pid: string
          _uid: string
        }
        Returns: undefined
      }
      _uni_player: {
        Args: { _at_campus?: boolean }
        Returns: {
          bal: number
          pid: string
          uid: string
        }[]
      }
      _uni_state: { Args: { _pid: string }; Returns: Json }
      _unit_active: {
        Args: { _mode: string; _until: string }
        Returns: boolean
      }
      _unit_has_any: { Args: { _pid: string }; Returns: boolean }
      _unit_me: { Args: Record<PropertyKey, never>; Returns: string }
      _unit_price: { Args: { _area: string; _what: string }; Returns: number }
      _unit_sync_player_home: {
        Args: {
          _code: string
          _mode: string
          _player_id: string
          _rent_until: string
          _slot: number
        }
        Returns: string
      }
      _wallet_credit: {
        Args: { _amount: number; _kind: string; _meta: Json; _who: string }
        Returns: undefined
      }
      achievements_list: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_actor_role: { Args: Record<PropertyKey, never>; Returns: string }
      admin_building_item_add: {
        Args: { _item: string; _slug: string; _x: number; _z: number }
        Returns: string
      }
      admin_building_item_delete: { Args: { _id: string }; Returns: undefined }
      admin_building_item_move: {
        Args: { _id: string; _rot: number; _x: number; _z: number }
        Returns: undefined
      }
      admin_can: { Args: { _action: string }; Returns: boolean }
      admin_club_add_track: {
        Args: { _path: string; _title: string; _url: string }
        Returns: string
      }
      admin_club_play: { Args: { _id: string }; Returns: undefined }
      admin_club_remove_track: { Args: { _id: string }; Returns: undefined }
      admin_console_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_find_players: { Args: { _q: string }; Returns: Json }
      admin_furniture_upsert: {
        Args: {
          _category: string
          _color: string
          _enabled: boolean
          _icon: string
          _id: string
          _model_url: string
          _name: string
          _price: number
          _shape: string
        }
        Returns: undefined
      }
      admin_goto_city: { Args: { _city: string }; Returns: Json }
      admin_gov_set: {
        Args: { _office: string; _player: string }
        Returns: undefined
      }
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
      admin_recent_marks: { Args: { _since: string }; Returns: Json }
      admin_search_players: { Args: { _query?: string }; Returns: Json }
      admin_set_boost: {
        Args: {
          _fly: boolean
          _levitate: boolean
          _speed: number
          _target: string
        }
        Returns: undefined
      }
      admin_treasury_add: { Args: { _amt: number }; Returns: undefined }
      admin_wallet_get: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_wallet_withdraw: { Args: { _amount: number }; Returns: Json }
      air_admin_appoint: {
        Args: { _rank: number; _role: string; _target: string }
        Returns: Json
      }
      air_admin_destination: {
        Args: {
          _city: string
          _code: string
          _country: string
          _enabled: boolean
          _minutes: number
          _price: number
        }
        Returns: Json
      }
      air_admin_flight: {
        Args: {
          _capacity: number
          _depart_in_min: number
          _dest: string
          _gate: string
          _price: number
        }
        Returns: Json
      }
      air_board_flight: { Args: { _booking: string }; Returns: Json }
      air_book: {
        Args: { _class: string; _flight: string; _seat: string }
        Returns: Json
      }
      air_cancel: { Args: { _booking: string }; Returns: Json }
      air_check_in: { Args: { _bags: number; _booking: string }; Returns: Json }
      air_ensure_schedule: { Args: Record<PropertyKey, never>; Returns: Json }
      air_flight_status: {
        Args: {
          _delay: number
          _flight: string
          _gate: string
          _status: string
        }
        Returns: Json
      }
      air_mission_claim: { Args: { _code: string }; Returns: Json }
      air_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      air_reschedule: {
        Args: { _booking: string; _new_flight: string }
        Returns: Json
      }
      air_shift_end: { Args: Record<PropertyKey, never>; Returns: Json }
      air_shift_start: { Args: Record<PropertyKey, never>; Returns: Json }
      air_shop_buy: { Args: { _code: string }; Returns: Json }
      app_release_history: { Args: Record<PropertyKey, never>; Returns: Json }
      app_release_latest: { Args: Record<PropertyKey, never>; Returns: Json }
      app_release_publish: {
        Args: {
          _platform: string
          _required?: boolean
          _url: string
          _version: string
          _whats_new: string
        }
        Returns: Json
      }
      assert_player_playable: {
        Args: { _player_id: string }
        Returns: undefined
      }
      attempt_crime: { Args: { _crime_type: string }; Returns: Json }
      auction_buy: { Args: { _code: string }; Returns: Json }
      auction_list: { Args: Record<PropertyKey, never>; Returns: Json }
      auction_rent: { Args: { _code: string }; Returns: Json }
      bail_pay: { Args: Record<PropertyKey, never>; Returns: Json }
      bank_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      bank_savings_move: {
        Args: { _amount: number; _deposit: boolean }
        Returns: Json
      }
      bank_transfer_username: {
        Args: { _amount: number; _username: string }
        Returns: Json
      }
      bank_vault_move: { Args: { _amount: number }; Returns: Json }
      book_city_transport: {
        Args: {
          _destination_city_id: string
          _mode: string
          _request_id?: string
        }
        Returns: Json
      }
      building_items_list: { Args: { _slug: string }; Returns: Json }
      buy_home_item: {
        Args: { _home_id: string; _item_id: string }
        Returns: Json
      }
      candidate_register: {
        Args: { _election: string; _use_party: boolean }
        Returns: Json
      }
      car_buy: { Args: { _id: string }; Returns: Json }
      car_catalog_list: { Args: Record<PropertyKey, never>; Returns: Json }
      car_set_active: { Args: { _id: string }; Returns: Json }
      case_hire_lawyer: {
        Args: { _id: string; _lawyer: string }
        Returns: Json
      }
      case_mine: { Args: Record<PropertyKey, never>; Returns: Json }
      case_pay: { Args: { _id: string }; Returns: Json }
      case_plea: { Args: { _id: string }; Returns: Json }
      casino_play: {
        Args: { _bet: number; _game: string; _pick: string }
        Returns: Json
      }
      child_adopt: { Args: { _cat: string }; Returns: Json }
      child_care: { Args: { _action: string; _id: string }; Returns: Json }
      child_school: { Args: { _id: string; _on: boolean }; Returns: Json }
      children_state: { Args: Record<PropertyKey, never>; Returns: Json }
      city_edit_delete: { Args: { _id: string }; Returns: boolean }
      city_edit_list: { Args: { _city?: string }; Returns: Json }
      city_edit_save: {
        Args: { _city?: string; _data: Json; _id: string; _kind: string }
        Returns: string
      }
      city_event_join: { Args: { _event: string }; Returns: Json }
      city_furn_list: { Args: { _building: string }; Returns: Json }
      city_furn_reset: {
        Args: { _building: string; _key?: string }
        Returns: boolean
      }
      city_furn_set: {
        Args: {
          _building: string
          _key: string
          _rot: number
          _x: number
          _z: number
        }
        Returns: boolean
      }
      city_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_club_drop: { Args: { _drop_id: string }; Returns: Json }
      club_bottles_list: { Args: Record<PropertyKey, never>; Returns: Json }
      club_buy_drink: {
        Args: { _slug: string; _target: string; _x: number; _z: number }
        Returns: Json
      }
      club_feed: { Args: { _slug: string }; Returns: Json }
      club_next: { Args: { _prev: string }; Returns: undefined }
      club_order_bottle: {
        Args: {
          _bottle: string
          _slug: string
          _target: string
          _x: number
          _z: number
        }
        Returns: Json
      }
      club_playlist: { Args: Record<PropertyKey, never>; Returns: Json }
      club_showdown_challenge: {
        Args: { _slug: string; _target: string }
        Returns: Json
      }
      club_showdown_respond: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      club_showdown_vote: {
        Args: { _id: string; _side: string }
        Returns: undefined
      }
      club_spray: {
        Args: {
          _amount: number
          _slug: string
          _target: string
          _x: number
          _z: number
        }
        Returns: Json
      }
      community_service: { Args: Record<PropertyKey, never>; Returns: Json }
      company_cash: {
        Args: { _amount: number; _deposit: boolean }
        Returns: Json
      }
      company_collect: { Args: Record<PropertyKey, never>; Returns: Json }
      company_found: {
        Args: { _industry: string; _name: string }
        Returns: Json
      }
      company_hire: {
        Args: { _role?: string; _salary: number; _username: string }
        Returns: Json
      }
      company_leave_or_fire: { Args: { _player_id?: string }; Returns: Json }
      company_respond_invite: {
        Args: { _accept: boolean; _company_id: string }
        Returns: Json
      }
      company_status: { Args: Record<PropertyKey, never>; Returns: Json }
      company_upgrade: { Args: Record<PropertyKey, never>; Returns: Json }
      court_access: { Args: Record<PropertyKey, never>; Returns: Json }
      court_add_witness: { Args: { _id: string; _name: string }; Returns: Json }
      court_ai_judge: { Args: { _id: string }; Returns: Json }
      court_appeal_decide: {
        Args: { _id: string; _overturn: boolean; _text: string }
        Returns: Json
      }
      court_appeal_file: {
        Args: { _id: string; _reason: string }
        Returns: Json
      }
      court_arrest_report: {
        Args: {
          _category: string
          _description: string
          _name: string
          _title: string
        }
        Returns: Json
      }
      court_docket: { Args: Record<PropertyKey, never>; Returns: Json }
      court_evidence: { Args: { _id: string; _text: string }; Returns: Json }
      court_file: {
        Args: {
          _category: string
          _defendant: string
          _description: string
          _title: string
        }
        Returns: Json
      }
      court_judgment: {
        Args: {
          _damages: number
          _fine: number
          _id: string
          _jail: number
          _text: string
          _verdict: string
        }
        Returns: Json
      }
      court_proceed: {
        Args: { _act: string; _id: string; _text: string }
        Returns: Json
      }
      court_request_hearing: { Args: { _id: string }; Returns: Json }
      court_schedule: {
        Args: { _id: string; _mins: number; _room: string }
        Returns: Json
      }
      court_take: { Args: { _as: string; _id: string }; Returns: Json }
      court_warrant_issue: {
        Args: { _name: string; _reason: string }
        Returns: Json
      }
      court_warrant_serve: { Args: { _id: string }; Returns: Json }
      court_warrants: { Args: Record<PropertyKey, never>; Returns: Json }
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
          build_style: string | null
          clout_points: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          face_style: string | null
          gender: string
          hair_color: string
          hair_style: string
          health: number
          heat_index: number
          hunger: number
          id: string
          is_admin: boolean
          is_banned: boolean
          is_frozen: boolean
          jail_return_location_id: string | null
          jail_until: string | null
          laptop_item_id: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          pants_color: string | null
          phone_model: string
          shirt_color: string
          shoe_color: string | null
          skill_corporate: number
          skill_hustle: number
          skill_street: number
          skill_tech: number
          skin_tone: string
          state_of_origin: string
          status_note: string
          style_rating: number
          title: string | null
          updated_at: string
          user_id: string
          username: string
          vehicle_item_id: string | null
          wanted_level: number
          worn: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      crime_bribe: { Args: Record<PropertyKey, never>; Returns: Json }
      crime_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      crime_commit: { Args: { _kind: string }; Returns: Json }
      daily_reward_claim: { Args: Record<PropertyKey, never>; Returns: Json }
      daily_reward_status: { Args: Record<PropertyKey, never>; Returns: Json }
      dm_add: { Args: { _pid: string }; Returns: Json }
      dm_find: { Args: { _q: string }; Returns: Json }
      dm_list: { Args: Record<PropertyKey, never>; Returns: Json }
      dm_me: { Args: Record<PropertyKey, never>; Returns: Json }
      dm_prefs_set: {
        Args: {
          _read_receipts: boolean
          _share_location: boolean
          _show_last_seen: boolean
          _show_online: boolean
        }
        Returns: Json
      }
      dm_remove: { Args: { _pid: string }; Returns: Json }
      dm_send: {
        Args: {
          _amount?: number
          _body: string
          _kind: string
          _reply?: string
          _to: string
        }
        Returns: Json
      }
      dm_sim_register: { Args: Record<PropertyKey, never>; Returns: Json }
      dm_thread: { Args: { _limit?: number; _with: string }; Returns: Json }
      doctor_treat: {
        Args: { _service: string; _target: string }
        Returns: Json
      }
      duel_challenge: {
        Args: { _stake: number; _target: string }
        Returns: undefined
      }
      duel_inbox: { Args: Record<PropertyKey, never>; Returns: Json }
      duel_respond: { Args: { _accept: boolean; _id: string }; Returns: Json }
      ec_mission_claim: { Args: { _code: string }; Returns: Json }
      ec_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      ec_report: { Args: { _body: string; _kind: string }; Returns: Json }
      ec_report_resolve: {
        Args: { _id: string; _verified: boolean }
        Returns: Json
      }
      ec_reports_list: { Args: Record<PropertyKey, never>; Returns: Json }
      ec_results: { Args: Record<PropertyKey, never>; Returns: Json }
      ec_shift_end: { Args: Record<PropertyKey, never>; Returns: Json }
      ec_shift_start: { Args: Record<PropertyKey, never>; Returns: Json }
      economy_policy_get: { Args: Record<PropertyKey, never>; Returns: Json }
      economy_policy_set: {
        Args: { _business: number; _income: number; _sales: number }
        Returns: Json
      }
      economy_treasury_grant: {
        Args: { _amount: number; _reason?: string; _username: string }
        Returns: Json
      }
      efcc_charge: { Args: { _reason: string; _target: string }; Returns: Json }
      efcc_investigate: { Args: { _target: string }; Returns: Json }
      efcc_watchlist: { Args: Record<PropertyKey, never>; Returns: Json }
      election_list: { Args: Record<PropertyKey, never>; Returns: Json }
      election_open: {
        Args: { _office: string; _reg_min: number; _vote_min: number }
        Returns: Json
      }
      election_schedule: { Args: Record<PropertyKey, never>; Returns: Json }
      election_vote: {
        Args: { _candidate: string; _election: string }
        Returns: Json
      }
      ensure_lagos_system_rows: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ensure_starter_home: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      expand_estate_interior: { Args: { _new_size: number }; Returns: Json }
      fac_duty_set: { Args: { _f: string; _on: boolean }; Returns: Json }
      fac_feed: { Args: { _f: string }; Returns: Json }
      fac_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      fac_post: {
        Args: { _body: string; _f: string; _kind?: string }
        Returns: Json
      }
      fac_roster: { Args: { _f: string }; Returns: Json }
      furniture_buy: { Args: { _item: string }; Returns: Json }
      furniture_catalog_list: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      furniture_mine: { Args: Record<PropertyKey, never>; Returns: Json }
      furniture_sell: { Args: { _id: string }; Returns: Json }
      furniture_set_stored: {
        Args: { _id: string; _stored: boolean }
        Returns: undefined
      }
      game_state: { Args: Record<PropertyKey, never>; Returns: Json }
      game_submit: { Args: { _game: string; _score: number }; Returns: Json }
      get_lagos_hustle_state: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_account_identity: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_home: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_life_identity: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_life_status: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_year_wrap: { Args: { p_year?: number }; Returns: Json }
      get_public_game_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      goal_choose: { Args: { _a: string }; Returns: Json }
      goal_claim: { Args: { _key: string }; Returns: Json }
      goal_state: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_announce: {
        Args: { _body: string; _title: string }
        Returns: undefined
      }
      gov_application_decide: {
        Args: { _action: string; _id: string; _note: string }
        Returns: Json
      }
      gov_applications_list: { Args: { _ministry?: string }; Returns: Json }
      gov_apply: {
        Args: { _letter: string; _ministry: string; _position: string }
        Returns: Json
      }
      gov_appoint: { Args: { _office: string; _target: string }; Returns: Json }
      gov_audit_list: { Args: { _limit?: number }; Returns: Json }
      gov_bid: {
        Args: { _note: string; _project: string; _quote: number }
        Returns: Json
      }
      gov_bids_list: { Args: { _project: string }; Returns: Json }
      gov_budget_enact_vacant: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      gov_budget_request: {
        Args: { _amount: number; _ministry: string; _note: string }
        Returns: Json
      }
      gov_budget_review: {
        Args: { _amount: number; _ministry: string; _note: string }
        Returns: Json
      }
      gov_budget_state: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_budget_submit: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_budget_vote: { Args: { _yes: boolean }; Returns: Json }
      gov_cabinet_seats: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_clock_in: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_company_register: { Args: { _name: string }; Returns: Json }
      gov_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_delegate: { Args: { _hours: number }; Returns: Json }
      gov_document_issue: {
        Args: {
          _body: string
          _kind: string
          _public: boolean
          _title: string
          _to: string
        }
        Returns: Json
      }
      gov_documents_list: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_emergency_action: {
        Args: { _agency: string; _directive: string; _id: string }
        Returns: Json
      }
      gov_emergency_close: { Args: { _id: string }; Returns: Json }
      gov_emergency_declare: {
        Args: { _desc: string; _kind: string; _sev: number; _title: string }
        Returns: Json
      }
      gov_emergency_fund: { Args: { _amt: number; _id: string }; Returns: Json }
      gov_emergency_list: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_employees_list: { Args: { _ministry: string }; Returns: Json }
      gov_evaluate: {
        Args: { _ministry: string; _note: string; _score: number }
        Returns: Json
      }
      gov_event_attend: { Args: { _id: string }; Returns: Json }
      gov_event_schedule: {
        Args: { _kind: string; _mins: number; _note: string; _title: string }
        Returns: Json
      }
      gov_event_set: { Args: { _id: string; _status: string }; Returns: Json }
      gov_events_list: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_investigation_close: {
        Args: { _id: string; _note: string }
        Returns: Json
      }
      gov_investigation_evidence: {
        Args: { _id: string; _text: string }
        Returns: Json
      }
      gov_investigation_open: {
        Args: { _kind: string; _subject: string; _summary: string }
        Returns: Json
      }
      gov_investigation_refer: { Args: { _id: string }; Returns: Json }
      gov_investigation_respond: {
        Args: { _id: string; _text: string }
        Returns: Json
      }
      gov_investigations_list: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      gov_invoice_pay: { Args: { _invoice: string }; Returns: Json }
      gov_invoice_submit: {
        Args: { _id: string; _milestone: number }
        Returns: Json
      }
      gov_ledger_list: { Args: { _limit?: number }; Returns: Json }
      gov_meeting_create: {
        Args: {
          _agenda: string
          _invitees: string[]
          _kind: string
          _mins: number
          _title: string
        }
        Returns: Json
      }
      gov_meeting_end: { Args: { _id: string }; Returns: Json }
      gov_meeting_join: { Args: { _id: string; _seat: number }; Returns: Json }
      gov_meeting_list: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_meeting_minutes: {
        Args: { _id: string; _text: string }
        Returns: Json
      }
      gov_meeting_motion: {
        Args: { _id: string; _text: string }
        Returns: Json
      }
      gov_meeting_start: { Args: { _id: string }; Returns: Json }
      gov_meeting_vote: {
        Args: { _motion: string; _yes: boolean }
        Returns: Json
      }
      gov_motion_close: { Args: { _motion: string }; Returns: Json }
      gov_my_access: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_my_card: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_performance: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_petition_resolve: {
        Args: { _id: string; _reply: string; _status: string }
        Returns: undefined
      }
      gov_petition_submit: {
        Args: { _body: string; _dept: string; _title: string }
        Returns: Json
      }
      gov_petitions_list: { Args: { _dept?: string }; Returns: Json }
      gov_player_lookup: { Args: { _q: string }; Returns: Json }
      gov_press_statement: {
        Args: { _body: string; _title: string }
        Returns: Json
      }
      gov_project_approve: {
        Args: { _id: string; _note: string; _ok: boolean }
        Returns: Json
      }
      gov_project_cancel: {
        Args: { _id: string; _reason: string }
        Returns: Json
      }
      gov_project_finance: {
        Args: { _id: string; _note: string; _ok: boolean }
        Returns: Json
      }
      gov_project_inspect: {
        Args: { _id: string; _note: string; _pass: boolean }
        Returns: Json
      }
      gov_project_propose: {
        Args: {
          _category: string
          _desc: string
          _scale: number
          _site: string
          _title: string
        }
        Returns: Json
      }
      gov_project_work: { Args: { _id: string }; Returns: Json }
      gov_projects_list: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_promote: {
        Args: { _note: string; _player: string; _position: string }
        Returns: Json
      }
      gov_remove: {
        Args: { _office: string; _reason: string; _target: string }
        Returns: Json
      }
      gov_resign: { Args: { _office: string }; Returns: undefined }
      gov_set_permsec: {
        Args: { _ministry: string; _target: string }
        Returns: Json
      }
      gov_sites_free: { Args: { _category: string }; Returns: Json }
      gov_tender_award: {
        Args: { _bid: string; _project: string; _why: string }
        Returns: Json
      }
      gov_tender_open: { Args: { _id: string; _mins: number }; Returns: Json }
      gov_terminate: {
        Args: { _player: string; _reason: string }
        Returns: Json
      }
      gov_vacancies: { Args: Record<PropertyKey, never>; Returns: Json }
      gov_world_sites: { Args: Record<PropertyKey, never>; Returns: Json }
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
      home_comfort: { Args: Record<PropertyKey, never>; Returns: Json }
      home_layout_get: { Args: Record<PropertyKey, never>; Returns: Json }
      home_layout_save: {
        Args: { _placements: Json; _walls: Json }
        Returns: undefined
      }
      home_like: { Args: { _owner: string }; Returns: Json }
      home_parties: { Args: Record<PropertyKey, never>; Returns: Json }
      home_party_join: { Args: { _host: string }; Returns: Json }
      home_party_start: { Args: { _title: string }; Returns: Json }
      home_relax: { Args: Record<PropertyKey, never>; Returns: Json }
      home_set_showcase: {
        Args: { _public: boolean; _title: string }
        Returns: Json
      }
      home_style_get: { Args: Record<PropertyKey, never>; Returns: Json }
      home_style_set: { Args: { _tile: string; _wall: string }; Returns: Json }
      home_tiers: { Args: Record<PropertyKey, never>; Returns: Json }
      home_top: { Args: Record<PropertyKey, never>; Returns: Json }
      home_tour: { Args: { _owner: string }; Returns: Json }
      hosp_admit: {
        Args: { _patient: string; _reason: string; _ward: string }
        Returns: Json
      }
      hosp_ambulance_arrive: { Args: { _id: string }; Returns: Json }
      hosp_ambulance_cancel: { Args: { _id: string }; Returns: Json }
      hosp_ambulance_request: { Args: { _note?: string }; Returns: Json }
      hosp_ambulance_status: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_applications_list: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      hosp_apply: { Args: { _note?: string; _position: string }; Returns: Json }
      hosp_appt_cancel: { Args: { _id: string }; Returns: Json }
      hosp_appt_staff: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_appt_taken: { Args: { _dept: string }; Returns: Json }
      hosp_book: { Args: { _dept: string; _slot: string }; Returns: Json }
      hosp_clock_in: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_consult: {
        Args: {
          _complaint: string
          _diagnosis: string
          _findings: string
          _notes?: string
          _patient: string
          _referral?: string
          _service: string
        }
        Returns: Json
      }
      hosp_desk_lookup: { Args: { _q: string }; Returns: Json }
      hosp_discharge: { Args: { _adm: string }; Returns: Json }
      hosp_dismiss: { Args: { _pid: string }; Returns: Json }
      hosp_dispense: { Args: { _rx: string }; Returns: Json }
      hosp_er_arrive: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_jobs: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_my_access: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_my_record: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_order_test: {
        Args: { _test: string; _visit: string }
        Returns: Json
      }
      hosp_orders_pending: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_patient_record: { Args: { _pid: string }; Returns: Json }
      hosp_pay: { Args: { _invoice: string }; Returns: Json }
      hosp_pay_all: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_prescribe: {
        Args: { _dosage: string; _drug: string; _qty?: number; _visit: string }
        Returns: Json
      }
      hosp_queue_call: { Args: { _dept?: string }; Returns: Json }
      hosp_queue_cancel: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_queue_join: {
        Args: { _complaint?: string; _dept: string }
        Returns: Json
      }
      hosp_queue_list: { Args: { _dept?: string }; Returns: Json }
      hosp_register: {
        Args: {
          _allergies?: string
          _blood?: string
          _contact?: string
          _target?: string
        }
        Returns: Json
      }
      hosp_register_user: {
        Args: {
          _allergies?: string
          _blood?: string
          _contact?: string
          _username: string
        }
        Returns: Json
      }
      hosp_resign: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_result_enter: {
        Args: { _order: string; _result: string }
        Returns: Json
      }
      hosp_review: {
        Args: { _app: string; _approve: boolean; _note?: string }
        Returns: Json
      }
      hosp_rx_pending: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_staff_list: { Args: Record<PropertyKey, never>; Returns: Json }
      hosp_staff_set: {
        Args: { _pid: string; _position: string }
        Returns: Json
      }
      hosp_triage: {
        Args: { _complaint?: string; _level: number; _patient: string }
        Returns: Json
      }
      hosp_ward_note: { Args: { _adm: string; _note: string }; Returns: Json }
      hosp_wards_state: { Args: Record<PropertyKey, never>; Returns: Json }
      hospital_emergency: { Args: Record<PropertyKey, never>; Returns: Json }
      hospital_insure: { Args: Record<PropertyKey, never>; Returns: Json }
      hospital_menu: { Args: Record<PropertyKey, never>; Returns: Json }
      hospital_treat: { Args: { _service: string }; Returns: Json }
      household_pay: { Args: Record<PropertyKey, never>; Returns: Json }
      household_set_autopay: { Args: { _on: boolean }; Returns: Json }
      household_view: { Args: Record<PropertyKey, never>; Returns: Json }
      initialize_lagos_hustle: { Args: { _background: string }; Returns: Json }
      judge_cases: { Args: Record<PropertyKey, never>; Returns: Json }
      judge_rule: {
        Args: { _fine: number; _id: string; _jail: number; _verdict: string }
        Returns: Json
      }
      lagos_apply_encounter: {
        Args: { _choice: string; _event_type: string }
        Returns: Json
      }
      lagos_buy_item: {
        Args: { _discount?: number; _item_id: string }
        Returns: Json
      }
      lagos_catalog: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          item_id: string
          item_name: string
          item_type: string
          price: number
        }[]
      }
      lagos_character_slot: {
        Args: {
          _action: string
          _display_name?: string
          _gender?: string
          _hair_color?: string
          _hair_style?: string
          _outfit_style?: string
          _shirt_color?: string
          _skin_tone?: string
          _slot: number
        }
        Returns: Json
      }
      lagos_current_prices: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_equip_item: { Args: { _inventory_id: string }; Returns: Json }
      lagos_forbes_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          background: string
          balance: number
          display_name: string
          housing_value: number
          location_id: string
          net_worth: number
          social_status: number
          user_id: string
          username: string
        }[]
      }
      lagos_hire_job: { Args: { _job_code: string }; Returns: Json }
      lagos_hustle_action: { Args: { _action: string }; Returns: Json }
      lagos_hustle_begin_home_action: {
        Args: { _action: string }
        Returns: Json
      }
      lagos_hustle_begin_venue_activity: {
        Args: { _action: string }
        Returns: Json
      }
      lagos_hustle_begin_work_shift: {
        Args: { _action: string }
        Returns: Json
      }
      lagos_hustle_billboards: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          location_id: string
          message: string
          title: string
          tone: string
        }[]
      }
      lagos_hustle_cancel_home_action: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      lagos_hustle_cancel_work_shift: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      lagos_hustle_complete_venue_activity: {
        Args: { _action: string }
        Returns: Json
      }
      lagos_hustle_transfer: {
        Args: { _amount: number; _kind?: string; _receiver: string }
        Returns: Json
      }
      lagos_hustle_travel: {
        Args: { _location_id: string; _mode: string }
        Returns: Json
      }
      lagos_hustle_work_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      lagos_inventory: {
        Args: Record<PropertyKey, never>
        Returns: {
          description: string
          id: string
          is_equipped: boolean
          item_id: string
          item_name: string
          item_type: string
          price: number
          quantity: number
        }[]
      }
      lagos_job_arrive_at_work: {
        Args: { _location_id: string }
        Returns: Json
      }
      lagos_job_end_shift: { Args: { _early?: boolean }; Returns: Json }
      lagos_job_interaction: { Args: { _choice: string }; Returns: Json }
      lagos_job_skip_today: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_job_start_shift: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_job_status: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_like_post: { Args: { _post: string }; Returns: Json }
      lagos_location_roster: {
        Args: { _location: string }
        Returns: {
          avatar: string
          balance: number
          display_name: string
          housing_tier: number
          net_worth: number
          online: boolean
          phone_model: string
          style_rating: number
          title: string
          user_id: string
          username: string
          vehicle_item_id: string
        }[]
      }
      lagos_offer_trade: {
        Args: { _buyer: string; _inventory: string; _price: number }
        Returns: Json
      }
      lagos_presence: {
        Args: { _location: string; _online?: boolean }
        Returns: Json
      }
      lagos_random_background: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      lagos_resolve_trade: {
        Args: { _accept: boolean; _trade: string }
        Returns: Json
      }
      lagos_return_home: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_simulate_store: { Args: { _pack: string }; Returns: Json }
      lagos_social_post: {
        Args: { _content: string }
        Returns: {
          avatar_url: string | null
          clout_points: number
          content: string
          created_at: string
          id: string
          likes_count: number
          reposts_count: number
          user_id: string
          username: string
        }
        SetofOptions: {
          from: "*"
          to: "social_posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      lagos_trade: {
        Args: { _asset: string; _quantity: number; _side: string }
        Returns: Json
      }
      lagos_trade_account: { Args: Record<PropertyKey, never>; Returns: Json }
      lagos_transfer_cash: {
        Args: { _amount: number; _kind?: string; _receiver: string }
        Returns: Json
      }
      lagos_use_item: { Args: { _inventory_id: string }; Returns: Json }
      lagos_venue_group_complete: {
        Args: { _session_id: string }
        Returns: Json
      }
      lagos_venue_group_join: { Args: { _session_id: string }; Returns: Json }
      lagos_venue_group_list: {
        Args: { _kind?: string; _location_id: string }
        Returns: Json
      }
      lagos_venue_group_start: {
        Args: { _kind: string; _location_id: string }
        Returns: Json
      }
      last_seen_get: { Args: Record<PropertyKey, never>; Returns: Json }
      last_seen_save: {
        Args: {
          _city: string
          _in_home: boolean
          _interior: string
          _x: number
          _z: number
        }
        Returns: undefined
      }
      lawyers_list: { Args: Record<PropertyKey, never>; Returns: Json }
      license_buy: { Args: { _kind: string }; Returns: Json }
      log_my_wrap_character: {
        Args: { _model_id: string; _model_label: string }
        Returns: undefined
      }
      love_activity: { Args: { _kind: string }; Returns: Json }
      love_end: { Args: Record<PropertyKey, never>; Returns: Json }
      love_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      love_request: {
        Args: { _kind: string; _target: string }
        Returns: undefined
      }
      love_respond: { Args: { _accept: boolean; _id: string }; Returns: Json }
      map_mark_spot: {
        Args: { _city?: string; _label: string; _x: number; _y: number }
        Returns: undefined
      }
      minister_action: { Args: { _kind: string }; Returns: Json }
      mission_claim: { Args: { _mission: string }; Returns: Json }
      mission_claimed: { Args: Record<PropertyKey, never>; Returns: string[] }
      mk_admin_evict: { Args: { _id: string }; Returns: Json }
      mk_admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      mk_admin_set_rent: { Args: { _id: string; _rent: number }; Returns: Json }
      mk_assistant_apply: { Args: { _id: string }; Returns: Json }
      mk_assistant_end: { Args: { _id: string }; Returns: Json }
      mk_buy: {
        Args: { _good: string; _qty: number; _stall: string }
        Returns: Json
      }
      mk_collect: { Args: { _id: string }; Returns: Json }
      mk_complaint: { Args: { _body: string }; Returns: Json }
      mk_complaint_resolve: { Args: { _id: string }; Returns: Json }
      mk_mission_claim: { Args: { _code: string }; Returns: Json }
      mk_order_deliver: { Args: { _id: string }; Returns: Json }
      mk_order_take: { Args: { _id: string }; Returns: Json }
      mk_orders_refresh: { Args: Record<PropertyKey, never>; Returns: Json }
      mk_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      mk_permit_buy: { Args: { _kind: string }; Returns: Json }
      mk_shift_end: { Args: Record<PropertyKey, never>; Returns: Json }
      mk_shift_start: { Args: Record<PropertyKey, never>; Returns: Json }
      mk_stall_price: {
        Args: { _good: string; _id: string; _price: number }
        Returns: Json
      }
      mk_stall_release: { Args: { _id: string }; Returns: Json }
      mk_stall_rename: { Args: { _id: string; _name: string }; Returns: Json }
      mk_stall_rent: { Args: { _days: number; _id: string }; Returns: Json }
      mk_stall_stock: {
        Args: { _good: string; _id: string; _qty: number }
        Returns: Json
      }
      mk_stall_view: { Args: { _id: string }; Returns: Json }
      mk_unit_buy: { Args: { _id: string }; Returns: Json }
      move_home_item: {
        Args: {
          _furniture_id: string
          _pos_x: number
          _pos_y: number
          _rotation?: number
        }
        Returns: boolean
      }
      my_active_car: { Args: Record<PropertyKey, never>; Returns: Json }
      my_boost: { Args: Record<PropertyKey, never>; Returns: Json }
      nc_admin_booking_status: {
        Args: { _id: string; _status: string }
        Returns: Json
      }
      nc_admin_dj: { Args: { _on: boolean; _username: string }; Returns: Json }
      nc_admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      nc_admin_set_config: {
        Args: {
          _always_open: boolean
          _close_hour: number
          _enabled: boolean
          _lounge: boolean
          _open_hour: number
          _pool: boolean
          _vip: boolean
        }
        Returns: Json
      }
      nc_admin_set_menu: {
        Args: { _enabled: boolean; _price: number; _slug: string }
        Returns: Json
      }
      nc_admin_set_table: {
        Args: { _enabled: boolean; _id: string; _name: string; _price: number }
        Returns: Json
      }
      nc_admin_set_type: {
        Args: {
          _blurb: string
          _enabled: boolean
          _name: string
          _price: number
          _slug: string
          _valid_minutes: number
        }
        Returns: Json
      }
      nc_book: {
        Args: {
          _date: string
          _guests: number
          _occasion: string
          _type: string
        }
        Returns: Json
      }
      nc_buy_ticket: { Args: { _type: string }; Returns: Json }
      nc_elevator: { Args: { _floor: number }; Returns: Json }
      nc_order: { Args: { _item: string }; Returns: Json }
      nc_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      nc_reserve_table: { Args: { _table: string }; Returns: Json }
      nc_tables_status: { Args: { _venue: string }; Returns: Json }
      newcomer_claim: { Args: Record<PropertyKey, never>; Returns: Json }
      newcomer_status: { Args: Record<PropertyKey, never>; Returns: Json }
      nightlife_action: { Args: { _action: string }; Returns: Json }
      npc_dialogue: {
        Args: { _action: string; _npc_id: string }
        Returns: Json
      }
      p2p_inbox: { Args: Record<PropertyKey, never>; Returns: Json }
      p2p_request: {
        Args: { _amt: number; _note: string; _target: string }
        Returns: undefined
      }
      p2p_respond: { Args: { _accept: boolean; _id: string }; Returns: Json }
      p2p_send: {
        Args: { _amt: number; _note: string; _target: string }
        Returns: Json
      }
      party_create: {
        Args: { _acr: string; _color: string; _name: string; _slogan: string }
        Returns: Json
      }
      party_donate: { Args: { _amt: number }; Returns: undefined }
      party_join: { Args: { _id: string }; Returns: undefined }
      party_kick: { Args: { _target: string }; Returns: undefined }
      party_leave: { Args: Record<PropertyKey, never>; Returns: undefined }
      party_list: { Args: Record<PropertyKey, never>; Returns: Json }
      party_members_list: { Args: { _id: string }; Returns: Json }
      party_pay: { Args: { _amt: number; _target: string }; Returns: undefined }
      party_set_role: {
        Args: { _role: string; _target: string }
        Returns: undefined
      }
      pay_legal_fine: { Args: { _case_id: string }; Returns: boolean }
      pay_weekly_rent: { Args: Record<PropertyKey, never>; Returns: Json }
      pd_file_report: { Args: { _body: string; _kind: string }; Returns: Json }
      pd_fleet_checkout: { Args: { _id: string }; Returns: Json }
      pd_fleet_list: { Args: Record<PropertyKey, never>; Returns: Json }
      pd_fleet_return: { Args: Record<PropertyKey, never>; Returns: Json }
      pd_promote: { Args: { _rank: number; _target: string }; Returns: Json }
      pd_report_close: {
        Args: { _id: string; _note: string }
        Returns: undefined
      }
      pd_reports_list: { Args: Record<PropertyKey, never>; Returns: Json }
      perform_gov_desk_activity: {
        Args: { _activity_id: string }
        Returns: Json
      }
      pet_adopt: { Args: { _kind: string; _name: string }; Returns: Json }
      pet_care: { Args: { _action: string }; Returns: Json }
      pharmacy_buy: { Args: { _item: string }; Returns: Json }
      player_search: { Args: { _q: string }; Returns: Json }
      police_arrest: {
        Args: { _minutes: number; _reason: string; _target: string }
        Returns: Json
      }
      police_fine: {
        Args: { _amount: number; _reason: string; _target: string }
        Returns: Json
      }
      police_hq_access: { Args: Record<PropertyKey, never>; Returns: Json }
      police_lift: { Args: { _floor: number }; Returns: Json }
      police_patrol: { Args: Record<PropertyKey, never>; Returns: Json }
      police_release: { Args: { _target: string }; Returns: undefined }
      police_report: { Args: { _desc: string; _target: string }; Returns: Json }
      police_wanted_list: { Args: Record<PropertyKey, never>; Returns: Json }
      polling_units_list: { Args: Record<PropertyKey, never>; Returns: Json }
      pres_appoint: {
        Args: { _office: string; _target: string }
        Returns: Json
      }
      pres_grant: {
        Args: { _amt: number; _note: string; _target: string }
        Returns: Json
      }
      pres_palliative: { Args: { _each: number }; Returns: Json }
      pres_pardon: { Args: { _target: string }; Returns: Json }
      pres_set_policy: { Args: { _key: string; _val: number }; Returns: Json }
      rel_end: { Args: { _id: string }; Returns: Json }
      rel_hangout: { Args: { _id: string }; Returns: Json }
      rel_list: { Args: Record<PropertyKey, never>; Returns: Json }
      rel_request: { Args: { _kind: string; _username: string }; Returns: Json }
      rel_respond: { Args: { _accept: boolean; _id: string }; Returns: Json }
      rent_house: { Args: { _house_id: string }; Returns: Json }
      report_crime: {
        Args: { _description: string; _incident_id: string }
        Returns: boolean
      }
      resolve_login_email: { Args: { _username: string }; Returns: string }
      resolve_recovery_email: { Args: { _username: string }; Returns: string }
      role_apply: { Args: { _role: string }; Returns: Json }
      role_appoint: {
        Args: { _rank: number; _role: string; _target: string }
        Returns: undefined
      }
      role_claim_salary: { Args: Record<PropertyKey, never>; Returns: Json }
      role_defs: { Args: Record<PropertyKey, never>; Returns: Json }
      role_quit: { Args: Record<PropertyKey, never>; Returns: undefined }
      rp_inbox: { Args: Record<PropertyKey, never>; Returns: Json }
      rp_inbox_clear: { Args: Record<PropertyKey, never>; Returns: undefined }
      rp_leaderboard: { Args: Record<PropertyKey, never>; Returns: Json }
      rp_players_here: { Args: Record<PropertyKey, never>; Returns: Json }
      rp_status: { Args: Record<PropertyKey, never>; Returns: Json }
      school_do: { Args: { _kind: string }; Returns: Json }
      server_join: { Args: Record<PropertyKey, never>; Returns: Json }
      server_leave: { Args: Record<PropertyKey, never>; Returns: undefined }
      server_time: { Args: Record<PropertyKey, never>; Returns: number }
      spawn_without_home: { Args: Record<PropertyKey, never>; Returns: Json }
      stadium_bet: {
        Args: { _match: string; _pick: string; _stake: number }
        Returns: Json
      }
      stadium_buy_ticket: {
        Args: { _match: string; _tier?: string }
        Returns: Json
      }
      stadium_cheer: { Args: { _match: string; _team: string }; Returns: Json }
      stadium_match_plan: { Args: { _match: string }; Returns: Json }
      stadium_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      staff_chauffeur_travel: { Args: { _location_id: string }; Returns: Json }
      staff_fire: { Args: { _staff: string }; Returns: Json }
      staff_hire: { Args: { _staff: string }; Returns: Json }
      staff_housekeeper_help: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      staff_pilot_flight: { Args: { _location_id: string }; Returns: Json }
      staff_state: { Args: Record<PropertyKey, never>; Returns: Json }
      street_delivery_complete: { Args: { _distance: number }; Returns: Json }
      submit_player_report: {
        Args: {
          _category: string
          _description: string
          _evidence?: Json
          _reported_player_id: string
        }
        Returns: string
      }
      sync_jail_state: { Args: Record<PropertyKey, never>; Returns: Json }
      tick_lagos_hustle: { Args: Record<PropertyKey, never>; Returns: Json }
      toggle_lagos_generator: { Args: { _on: boolean }; Returns: Json }
      touch_presence: { Args: { _session_id: string }; Returns: boolean }
      travel_to_location: {
        Args: { _location_id: string }
        Returns: {
          avatar: string
          background: string
          balance: number
          build_style: string | null
          clout_points: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          face_style: string | null
          gender: string
          hair_color: string
          hair_style: string
          health: number
          heat_index: number
          hunger: number
          id: string
          is_admin: boolean
          is_banned: boolean
          is_frozen: boolean
          jail_return_location_id: string | null
          jail_until: string | null
          laptop_item_id: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          pants_color: string | null
          phone_model: string
          shirt_color: string
          shoe_color: string | null
          skill_corporate: number
          skill_hustle: number
          skill_street: number
          skill_tech: number
          skin_tone: string
          state_of_origin: string
          status_note: string
          style_rating: number
          title: string | null
          updated_at: string
          user_id: string
          username: string
          vehicle_item_id: string | null
          wanted_level: number
          worn: NonNullable<Json>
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
      unit_buy_building: { Args: { _code: string }; Returns: Json }
      unit_buy_interior: {
        Args: { _code: string; _slot: number }
        Returns: Json
      }
      unit_dues: { Args: Record<PropertyKey, never>; Returns: Json }
      unit_enter: { Args: { _code: string; _slot: number }; Returns: Json }
      unit_invite: {
        Args: { _code: string; _slot: number; _username: string }
        Returns: Json
      }
      unit_knock: { Args: { _code: string; _slot: number }; Returns: string }
      unit_knock_status: { Args: { _id: string }; Returns: string }
      unit_market: { Args: { _area: string }; Returns: Json }
      unit_panel: { Args: { _code: string }; Returns: Json }
      unit_pay_dues: { Args: { _code: string; _slot: number }; Returns: Json }
      unit_pending_knocks: { Args: Record<PropertyKey, never>; Returns: Json }
      unit_rent_interior: {
        Args: { _code: string; _slot: number }
        Returns: Json
      }
      unit_respond_knock: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      university_attend_lecture: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      university_bukka_meal: { Args: Record<PropertyKey, never>; Returns: Json }
      university_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      university_exam_start: { Args: Record<PropertyKey, never>; Returns: Json }
      university_exam_submit: { Args: { _answers: number[] }; Returns: Json }
      university_matriculate: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      university_pay_tuition: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      university_register: { Args: { _major: string }; Returns: Json }
      university_resit: { Args: Record<PropertyKey, never>; Returns: Json }
      university_status: { Args: Record<PropertyKey, never>; Returns: Json }
      university_study: { Args: Record<PropertyKey, never>; Returns: Json }
      update_character_look: {
        Args: {
          _build: string
          _face: string
          _hair_color: string
          _hair_style: string
          _outfit_style: string
          _pants_color: string
          _shirt_color: string
          _shoe_color: string
          _skin: string
        }
        Returns: {
          avatar: string
          background: string
          balance: number
          build_style: string | null
          clout_points: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          face_style: string | null
          gender: string
          hair_color: string
          hair_style: string
          health: number
          heat_index: number
          hunger: number
          id: string
          is_admin: boolean
          is_banned: boolean
          is_frozen: boolean
          jail_return_location_id: string | null
          jail_until: string | null
          laptop_item_id: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          pants_color: string | null
          phone_model: string
          shirt_color: string
          shoe_color: string | null
          skill_corporate: number
          skill_hustle: number
          skill_street: number
          skill_tech: number
          skin_tone: string
          state_of_origin: string
          status_note: string
          style_rating: number
          title: string | null
          updated_at: string
          user_id: string
          username: string
          vehicle_item_id: string | null
          wanted_level: number
          worn: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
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
          build_style: string | null
          clout_points: number
          created_at: string
          date_of_birth: string
          display_name: string
          efcc_risk: number
          energy: number
          face_style: string | null
          gender: string
          hair_color: string
          hair_style: string
          health: number
          heat_index: number
          hunger: number
          id: string
          is_admin: boolean
          is_banned: boolean
          is_frozen: boolean
          jail_return_location_id: string | null
          jail_until: string | null
          laptop_item_id: string | null
          location_id: string
          muted_until: string | null
          neighborhood: string
          outfit_style: string
          pants_color: string | null
          phone_model: string
          shirt_color: string
          shoe_color: string | null
          skill_corporate: number
          skill_hustle: number
          skill_street: number
          skill_tech: number
          skin_tone: string
          state_of_origin: string
          status_note: string
          style_rating: number
          title: string | null
          updated_at: string
          user_id: string
          username: string
          vehicle_item_id: string | null
          wanted_level: number
          worn: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      updates_feed: { Args: Record<PropertyKey, never>; Returns: Json }
      username_available: { Args: { _username: string }; Returns: boolean }
      venue_catalog: { Args: { _slug: string }; Returns: Json }
      venue_do: {
        Args: { _score?: number; _sid: string; _slug: string }
        Returns: Json
      }
      venue_ticket_buy: { Args: { _slug: string }; Returns: Json }
      venue_ticket_status: { Args: { _slug: string }; Returns: Json }
      verify_recovery_email: {
        Args: { _recovery_email: string; _username: string }
        Returns: boolean
      }
      voter_register: { Args: { _unit: number }; Returns: Json }
      wardrobe_buy: { Args: { _item: string }; Returns: Json }
      wardrobe_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      wardrobe_mine: { Args: Record<PropertyKey, never>; Returns: Json }
      wardrobe_wear: { Args: { _item: string; _slot: string }; Returns: Json }
      yard_chore: { Args: { _kind: string }; Returns: Json }
      yard_state: { Args: Record<PropertyKey, never>; Returns: Json }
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
