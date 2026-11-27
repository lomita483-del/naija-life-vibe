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
      achievements: {
        Row: {
          created_at: string
          description: string
          id: string
          reward_cash: number
          reward_title: string | null
          title: string
        }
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
          metadata: Json
          multiplier: number
          title: string
        }
        Insert: {
          created_at?: string
          event_type: string
          expires_at: string
          id?: string
          metadata?: Json
          multiplier?: number
          title: string
        }
        Update: {
          created_at?: string
          event_type?: string
          expires_at?: string
          id?: string
          metadata?: Json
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
      admin_wallet: {
        Row: {
          balance: number
          id: number
        }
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
      association_members: {
        Row: {
          association_id: string
          joined_at: string
          role: string
          user_id: string
        }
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
      city_npcs: {
        Row: {
          avatar: string | null
          created_at: string
          dialogue: Json
          enabled: boolean
          gender: string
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
          gender?: string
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
          gender?: string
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
      club_bottles: {
        Row: {
          icon: string
          id: string
          name: string
          price: number
          sort: number
          tier: number
        }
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
      election_ballots: {
        Row: {
          candidate_id: string
          created_at: string
          election_id: string
          unit_id: number
          voter_id: string
        }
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
      election_votes: {
        Row: {
          created_at: string
          election_id: string
          voter_id: string
        }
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
      gov_announcements: {
        Row: {
          author: string | null
          author_title: string
          body: string
          created_at: string
          id: string
          title: string
        }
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
      gov_policy: {
        Row: {
          key: string
          until: string | null
          val: number
        }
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
      gov_treasury: {
        Row: {
          balance: number
          id: number
        }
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
        Insert: {
          activity_config?: Json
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
          activity_config?: Json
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
      player_achievements: {
        Row: {
          earned_at: string
          key: string
          player_id: string
        }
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
      player_furniture: {
        Row: {
          created_at: string
          id: string
          item_id: string
          player_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          player_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          player_id?: string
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
          online: boolean
          player_id: string
          session_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          last_seen_at?: string
          location_id?: string | null
          online?: boolean
          player_id: string
          session_id: string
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
        }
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
      polling_units: {
        Row: {
          id: number
          name: string
          slug: string
          ward: string
        }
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
          created_at: string
          defendant: string
          fine: number
          id: string
          jail_minutes: number
          judge: string | null
          kind: string
          lawyer: string | null
          officer: string | null
          ruled_at: string | null
          status: string
          title: string
          verdict: string | null
        }
        Insert: {
          created_at?: string
          defendant: string
          fine?: number
          id?: string
          jail_minutes?: number
          judge?: string | null
          kind: string
          lawyer?: string | null
          officer?: string | null
          ruled_at?: string | null
          status?: string
          title: string
          verdict?: string | null
        }
        Update: {
          created_at?: string
          defendant?: string
          fine?: number
          id?: string
          jail_minutes?: number
          judge?: string | null
          kind?: string
          lawyer?: string | null
          officer?: string | null
          ruled_at?: string | null
          status?: string
          title?: string
          verdict?: string | null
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
        ]
      }
      rp_cooldown: {
        Row: {
          key: string
          player_id: string
          until: string
        }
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
      social_post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string | null
          user_id: string | null
          username: string
        }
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
          hg: number | null
          home: string
          id: string
          kickoff: string
          odds_away: number
          odds_draw: number
          odds_home: number
          status: string
        }
        Insert: {
          ag?: number | null
          away: string
          cheer_away?: number
          cheer_home?: number
          created_at?: string
          hg?: number | null
          home: string
          id?: string
          kickoff: string
          odds_away: number
          odds_draw: number
          odds_home: number
          status?: string
        }
        Update: {
          ag?: number | null
          away?: string
          cheer_away?: number
          cheer_home?: number
          created_at?: string
          hg?: number | null
          home?: string
          id?: string
          kickoff?: string
          odds_away?: number
          odds_draw?: number
          odds_home?: number
          status?: string
        }
        Relationships: []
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
          questions: Json
          tuition: number
        }
        Insert: {
          code: string
          degree: string
          name: string
          passage: string
          perk: string
          questions: Json
          tuition: number
        }
        Update: {
          code?: string
          degree?: string
          name?: string
          passage?: string
          perk?: string
          questions?: Json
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
          stat_bonus: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_name: string
          placed_x?: number
          placed_y?: number
          rotation?: number
          stat_bonus?: Json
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
          stat_bonus?: Json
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
      virtual_store_orders: {
        Row: {
          created_at: string
          game_naira: number
          id: string
          pack_id: string
          payment_mode: string
          user_id: string
        }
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
      _announce: {
        Args: { _body: string; _pid: string; _title: string }
        Returns: undefined
      }
      _auction_player: {
        Args: never
        Returns: {
          pid: string
          uid: string
        }[]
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
      _election_tick: { Args: never; Returns: undefined }
      _is_admin_pid: { Args: { _pid: string }; Returns: boolean }
      _is_game_admin: { Args: never; Returns: boolean }
      _match_tick: { Args: never; Returns: undefined }
      _notify: {
        Args: { _body: string; _pid: string; _title: string }
        Returns: undefined
      }
      _office: { Args: { _office: string; _pid: string }; Returns: boolean }
      _party_of: { Args: { _pid: string }; Returns: string }
      _party_role: { Args: { _pid: string }; Returns: string }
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
      _rp_me: { Args: never; Returns: string }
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
      _unit_me: { Args: never; Returns: string }
      _unit_price: { Args: { _area: string; _what: string }; Returns: number }
      _wallet_credit: {
        Args: { _amount: number; _kind: string; _meta: Json; _who: string }
        Returns: undefined
      }
      achievements_list: { Args: never; Returns: Json }
      admin_actor_role: { Args: never; Returns: string }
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
      admin_console_snapshot: { Args: never; Returns: Json }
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
      admin_wallet_get: { Args: never; Returns: Json }
      admin_wallet_withdraw: { Args: { _amount: number }; Returns: Json }
      assert_player_playable: {
        Args: { _player_id: string }
        Returns: undefined
      }
      attempt_crime: { Args: { _crime_type: string }; Returns: Json }
      auction_buy: { Args: { _code: string }; Returns: Json }
      auction_list: { Args: never; Returns: Json }
      auction_rent: { Args: { _code: string }; Returns: Json }
      bail_pay: { Args: never; Returns: Json }
      bank_overview: { Args: never; Returns: Json }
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
      car_catalog_list: { Args: never; Returns: Json }
      car_set_active: { Args: { _id: string }; Returns: Json }
      case_hire_lawyer: {
        Args: { _id: string; _lawyer: string }
        Returns: Json
      }
      case_mine: { Args: never; Returns: Json }
      case_pay: { Args: { _id: string }; Returns: Json }
      case_plea: { Args: { _id: string }; Returns: Json }
      casino_play: {
        Args: { _bet: number; _game: string; _pick: string }
        Returns: Json
      }
      claim_club_drop: { Args: { _drop_id: string }; Returns: Json }
      club_bottles_list: { Args: never; Returns: Json }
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
      club_playlist: { Args: never; Returns: Json }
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
      community_service: { Args: never; Returns: Json }
      company_cash: {
        Args: { _amount: number; _deposit: boolean }
        Returns: Json
      }
      company_collect: { Args: never; Returns: Json }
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
      company_status: { Args: never; Returns: Json }
      company_upgrade: { Args: never; Returns: Json }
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
        }
        SetofOptions: {
          from: "*"
          to: "players"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      crime_bribe: { Args: never; Returns: Json }
      crime_catalog: { Args: never; Returns: Json }
      crime_commit: { Args: { _kind: string }; Returns: Json }
      doctor_treat: {
        Args: { _service: string; _target: string }
        Returns: Json
      }
      duel_challenge: {
        Args: { _stake: number; _target: string }
        Returns: undefined
      }
      duel_inbox: { Args: never; Returns: Json }
      duel_respond: { Args: { _accept: boolean; _id: string }; Returns: Json }
      election_list: { Args: never; Returns: Json }
      election_open: {
        Args: { _office: string; _reg_min: number; _vote_min: number }
        Returns: Json
      }
      election_vote: {
        Args: { _candidate: string; _election: string }
        Returns: Json
      }
      ensure_lagos_system_rows: { Args: never; Returns: undefined }
      ensure_starter_home: { Args: never; Returns: undefined }
      furniture_buy: { Args: { _item: string }; Returns: Json }
      furniture_catalog_list: { Args: never; Returns: Json }
      furniture_mine: { Args: never; Returns: Json }
      game_state: { Args: never; Returns: Json }
      game_submit: { Args: { _game: string; _score: number }; Returns: Json }
      get_lagos_hustle_state: { Args: never; Returns: Json }
      get_my_account_identity: { Args: never; Returns: Json }
      get_my_home: { Args: never; Returns: Json }
      get_my_life_identity: { Args: never; Returns: Json }
      get_my_life_status: { Args: never; Returns: Json }
      get_public_game_settings: { Args: never; Returns: Json }
      gov_announce: {
        Args: { _body: string; _title: string }
        Returns: undefined
      }
      gov_overview: { Args: never; Returns: Json }
      gov_resign: { Args: { _office: string }; Returns: undefined }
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
      hospital_emergency: { Args: never; Returns: Json }
      hospital_insure: { Args: never; Returns: Json }
      hospital_menu: { Args: never; Returns: Json }
      hospital_treat: { Args: { _service: string }; Returns: Json }
      initialize_lagos_hustle: { Args: { _background: string }; Returns: Json }
      judge_cases: { Args: never; Returns: Json }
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
        Args: never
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
      lagos_current_prices: { Args: never; Returns: Json }
      lagos_equip_item: { Args: { _inventory_id: string }; Returns: Json }
      lagos_forbes_leaderboard: {
        Args: never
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
      lagos_hustle_cancel_home_action: { Args: never; Returns: Json }
      lagos_hustle_cancel_work_shift: { Args: never; Returns: Json }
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
      lagos_hustle_work_status: { Args: never; Returns: Json }
      lagos_inventory: {
        Args: never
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
      lagos_job_skip_today: { Args: never; Returns: Json }
      lagos_job_start_shift: { Args: never; Returns: Json }
      lagos_job_status: { Args: never; Returns: Json }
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
      lagos_random_background: { Args: never; Returns: string }
      lagos_resolve_trade: {
        Args: { _accept: boolean; _trade: string }
        Returns: Json
      }
      lagos_return_home: { Args: never; Returns: Json }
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
      lagos_trade_account: { Args: never; Returns: Json }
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
      lawyers_list: { Args: never; Returns: Json }
      license_buy: { Args: { _kind: string }; Returns: Json }
      love_activity: { Args: { _kind: string }; Returns: Json }
      love_end: { Args: never; Returns: Json }
      love_overview: { Args: never; Returns: Json }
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
      move_home_item: {
        Args: {
          _furniture_id: string
          _pos_x: number
          _pos_y: number
          _rotation?: number
        }
        Returns: boolean
      }
      my_active_car: { Args: never; Returns: Json }
      my_boost: { Args: never; Returns: Json }
      nightlife_action: { Args: { _action: string }; Returns: Json }
      npc_dialogue: {
        Args: { _action: string; _npc_id: string }
        Returns: Json
      }
      p2p_inbox: { Args: never; Returns: Json }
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
      party_leave: { Args: never; Returns: undefined }
      party_list: { Args: never; Returns: Json }
      party_members_list: { Args: { _id: string }; Returns: Json }
      party_pay: { Args: { _amt: number; _target: string }; Returns: undefined }
      party_set_role: {
        Args: { _role: string; _target: string }
        Returns: undefined
      }
      pay_legal_fine: { Args: { _case_id: string }; Returns: boolean }
      pay_weekly_rent: { Args: never; Returns: Json }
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
      police_patrol: { Args: never; Returns: Json }
      police_release: { Args: { _target: string }; Returns: undefined }
      police_report: { Args: { _desc: string; _target: string }; Returns: Json }
      police_wanted_list: { Args: never; Returns: Json }
      polling_units_list: { Args: never; Returns: Json }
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
      rel_list: { Args: never; Returns: Json }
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
      role_claim_salary: { Args: never; Returns: Json }
      role_defs: { Args: never; Returns: Json }
      role_quit: { Args: never; Returns: undefined }
      rp_inbox: { Args: never; Returns: Json }
      rp_inbox_clear: { Args: never; Returns: undefined }
      rp_leaderboard: { Args: never; Returns: Json }
      rp_players_here: { Args: never; Returns: Json }
      rp_status: { Args: never; Returns: Json }
      school_do: { Args: { _kind: string }; Returns: Json }
      stadium_bet: {
        Args: { _match: string; _pick: string; _stake: number }
        Returns: Json
      }
      stadium_cheer: { Args: { _match: string; _team: string }; Returns: Json }
      stadium_overview: { Args: never; Returns: Json }
      submit_player_report: {
        Args: {
          _category: string
          _description: string
          _evidence?: Json
          _reported_player_id: string
        }
        Returns: string
      }
      tick_lagos_hustle: { Args: never; Returns: Json }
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
      unit_buy_interior: { Args: { _code: string; _slot: number }; Returns: Json }
      unit_dues: { Args: never; Returns: Json }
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
      unit_pending_knocks: { Args: never; Returns: Json }
      unit_rent_interior: {
        Args: { _code: string; _slot: number }
        Returns: Json
      }
      unit_respond_knock: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      university_attend_lecture: { Args: never; Returns: Json }
      university_bukka_meal: { Args: never; Returns: Json }
      university_catalog: { Args: never; Returns: Json }
      university_exam_start: { Args: never; Returns: Json }
      university_exam_submit: { Args: { _answers: number[] }; Returns: Json }
      university_matriculate: { Args: never; Returns: Json }
      university_pay_tuition: { Args: never; Returns: Json }
      university_register: { Args: { _major: string }; Returns: Json }
      university_resit: { Args: never; Returns: Json }
      university_status: { Args: never; Returns: Json }
      university_study: { Args: never; Returns: Json }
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
      voter_register: { Args: { _unit: number }; Returns: Json }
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
