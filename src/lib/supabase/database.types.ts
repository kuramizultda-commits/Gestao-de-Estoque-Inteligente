export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      aprovacao: {
        Row: {
          decidido_em: string;
          decidido_por: string;
          decisao: Database["public"]["Enums"]["decisao_aprovacao"];
          estabelecimento_id: string;
          id: string;
          observacao: string | null;
          pedido_id: string;
        };
        ComputedFields: never;
        Insert: {
          decidido_em?: string;
          decidido_por?: string;
          decisao: Database["public"]["Enums"]["decisao_aprovacao"];
          estabelecimento_id: string;
          id?: string;
          observacao?: string | null;
          pedido_id: string;
        };
        Update: {
          decidido_em?: string;
          decidido_por?: string;
          decisao?: Database["public"]["Enums"]["decisao_aprovacao"];
          estabelecimento_id?: string;
          id?: string;
          observacao?: string | null;
          pedido_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "aprovacao_estabelecimento_id_pedido_id_fkey";
            columns: ["estabelecimento_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedido";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      categoria: {
        Row: {
          estabelecimento_id: string;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          estabelecimento_id: string;
          id?: string;
          nome: string;
        };
        Update: {
          estabelecimento_id?: string;
          id?: string;
          nome?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categoria_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      convite_usuario: {
        Row: {
          aceito_em: string | null;
          cancelado_em: string | null;
          convidado_por: string;
          criado_em: string;
          email: string;
          estabelecimento_id: string;
          expira_em: string;
          id: string;
          perfil: Database["public"]["Enums"]["perfil"];
        };
        ComputedFields: never;
        Insert: {
          aceito_em?: string | null;
          cancelado_em?: string | null;
          convidado_por?: string;
          criado_em?: string;
          email: string;
          estabelecimento_id: string;
          expira_em?: string;
          id?: string;
          perfil: Database["public"]["Enums"]["perfil"];
        };
        Update: {
          aceito_em?: string | null;
          cancelado_em?: string | null;
          convidado_por?: string;
          criado_em?: string;
          email?: string;
          estabelecimento_id?: string;
          expira_em?: string;
          id?: string;
          perfil?: Database["public"]["Enums"]["perfil"];
        };
        Relationships: [
          {
            foreignKeyName: "convite_usuario_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      cotacao: {
        Row: {
          criado_em: string;
          criado_por: string;
          estabelecimento_id: string;
          id: string;
          status: Database["public"]["Enums"]["status_cotacao"];
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          criado_por?: string;
          estabelecimento_id: string;
          id?: string;
          status?: Database["public"]["Enums"]["status_cotacao"];
        };
        Update: {
          criado_em?: string;
          criado_por?: string;
          estabelecimento_id?: string;
          id?: string;
          status?: Database["public"]["Enums"]["status_cotacao"];
        };
        Relationships: [
          {
            foreignKeyName: "cotacao_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      cotacao_fornecedor: {
        Row: {
          canal: Database["public"]["Enums"]["canal_contato"];
          cotacao_id: string;
          criado_em: string;
          enviado_em: string | null;
          estabelecimento_id: string;
          expira_em: string;
          fornecedor_id: string;
          id: string;
          respondido_em: string | null;
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          canal?: Database["public"]["Enums"]["canal_contato"];
          cotacao_id: string;
          criado_em?: string;
          enviado_em?: string | null;
          estabelecimento_id: string;
          expira_em?: string;
          fornecedor_id: string;
          id?: string;
          respondido_em?: string | null;
          token_hash: string;
        };
        Update: {
          canal?: Database["public"]["Enums"]["canal_contato"];
          cotacao_id?: string;
          criado_em?: string;
          enviado_em?: string | null;
          estabelecimento_id?: string;
          expira_em?: string;
          fornecedor_id?: string;
          id?: string;
          respondido_em?: string | null;
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cotacao_fornecedor_estabelecimento_id_cotacao_id_fkey";
            columns: ["estabelecimento_id", "cotacao_id"];
            isOneToOne: false;
            referencedRelation: "cotacao";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "cotacao_fornecedor_estabelecimento_id_fornecedor_id_fkey";
            columns: ["estabelecimento_id", "fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedor";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      estabelecimento: {
        Row: {
          ativo: boolean;
          criado_em: string;
          eh_demo: boolean;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          criado_em?: string;
          eh_demo?: boolean;
          id?: string;
          nome: string;
        };
        Update: {
          ativo?: boolean;
          criado_em?: string;
          eh_demo?: boolean;
          id?: string;
          nome?: string;
        };
        Relationships: [];
      };
      fornecedor: {
        Row: {
          ativo: boolean;
          canal_preferido: Database["public"]["Enums"]["canal_contato"];
          contato_nome: string | null;
          criado_em: string;
          email: string | null;
          estabelecimento_id: string;
          id: string;
          nome: string;
          pedido_minimo: number | null;
          prazo_entrega_dias: number | null;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          canal_preferido?: Database["public"]["Enums"]["canal_contato"];
          contato_nome?: string | null;
          criado_em?: string;
          email?: string | null;
          estabelecimento_id: string;
          id?: string;
          nome: string;
          pedido_minimo?: number | null;
          prazo_entrega_dias?: number | null;
          whatsapp?: string | null;
        };
        Update: {
          ativo?: boolean;
          canal_preferido?: Database["public"]["Enums"]["canal_contato"];
          contato_nome?: string | null;
          criado_em?: string;
          email?: string | null;
          estabelecimento_id?: string;
          id?: string;
          nome?: string;
          pedido_minimo?: number | null;
          prazo_entrega_dias?: number | null;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fornecedor_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      item_cotacao: {
        Row: {
          cotacao_id: string;
          estabelecimento_id: string;
          id: string;
          produto_id: string;
          quantidade: number;
        };
        ComputedFields: never;
        Insert: {
          cotacao_id: string;
          estabelecimento_id: string;
          id?: string;
          produto_id: string;
          quantidade: number;
        };
        Update: {
          cotacao_id?: string;
          estabelecimento_id?: string;
          id?: string;
          produto_id?: string;
          quantidade?: number;
        };
        Relationships: [
          {
            foreignKeyName: "item_cotacao_estabelecimento_id_cotacao_id_fkey";
            columns: ["estabelecimento_id", "cotacao_id"];
            isOneToOne: false;
            referencedRelation: "cotacao";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "item_cotacao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "item_cotacao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      item_pedido: {
        Row: {
          estabelecimento_id: string;
          id: string;
          pedido_id: string;
          preco_unitario: number;
          produto_id: string;
          quantidade: number;
        };
        ComputedFields: never;
        Insert: {
          estabelecimento_id: string;
          id?: string;
          pedido_id: string;
          preco_unitario: number;
          produto_id: string;
          quantidade: number;
        };
        Update: {
          estabelecimento_id?: string;
          id?: string;
          pedido_id?: string;
          preco_unitario?: number;
          produto_id?: string;
          quantidade?: number;
        };
        Relationships: [
          {
            foreignKeyName: "item_pedido_estabelecimento_id_pedido_id_fkey";
            columns: ["estabelecimento_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedido";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "item_pedido_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "item_pedido_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      item_resposta: {
        Row: {
          cotacao_id: string;
          estabelecimento_id: string;
          id: string;
          item_cotacao_id: string;
          preco_unitario: number | null;
          resposta_id: string;
        };
        ComputedFields: never;
        Insert: {
          cotacao_id: string;
          estabelecimento_id: string;
          id?: string;
          item_cotacao_id: string;
          preco_unitario?: number | null;
          resposta_id: string;
        };
        Update: {
          cotacao_id?: string;
          estabelecimento_id?: string;
          id?: string;
          item_cotacao_id?: string;
          preco_unitario?: number | null;
          resposta_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "item_resposta_estabelecimento_id_cotacao_id_item_cotacao_i_fkey";
            columns: ["estabelecimento_id", "cotacao_id", "item_cotacao_id"];
            isOneToOne: false;
            referencedRelation: "item_cotacao";
            referencedColumns: ["estabelecimento_id", "cotacao_id", "id"];
          },
          {
            foreignKeyName: "item_resposta_estabelecimento_id_cotacao_id_resposta_id_fkey";
            columns: ["estabelecimento_id", "cotacao_id", "resposta_id"];
            isOneToOne: false;
            referencedRelation: "resposta_fornecedor";
            referencedColumns: ["estabelecimento_id", "cotacao_id", "id"];
          },
        ];
      };
      log_auditoria: {
        Row: {
          antes: Json | null;
          autor_id: string | null;
          criado_em: string;
          depois: Json | null;
          estabelecimento_id: string;
          id: number;
          operacao: string;
          registro_id: string;
          tabela: string;
          via_suporte: boolean;
        };
        ComputedFields: never;
        Insert: {
          antes?: Json | null;
          autor_id?: string | null;
          criado_em?: string;
          depois?: Json | null;
          estabelecimento_id: string;
          id?: never;
          operacao: string;
          registro_id: string;
          tabela: string;
          via_suporte?: boolean;
        };
        Update: {
          antes?: Json | null;
          autor_id?: string | null;
          criado_em?: string;
          depois?: Json | null;
          estabelecimento_id?: string;
          id?: never;
          operacao?: string;
          registro_id?: string;
          tabela?: string;
          via_suporte?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "log_auditoria_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      movimentacao: {
        Row: {
          criado_em: string;
          estabelecimento_id: string;
          id: string;
          motivo: string;
          pedido_id: string | null;
          produto_id: string;
          quantidade: number;
          responsavel_id: string;
          saldo_anterior: number;
          saldo_posterior: number;
          tipo: Database["public"]["Enums"]["tipo_movimentacao"];
          via_suporte: boolean;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          estabelecimento_id: string;
          id?: string;
          motivo: string;
          pedido_id?: string | null;
          produto_id: string;
          quantidade: number;
          responsavel_id?: string;
          saldo_anterior: number;
          saldo_posterior: number;
          tipo: Database["public"]["Enums"]["tipo_movimentacao"];
          via_suporte?: boolean;
        };
        Update: {
          criado_em?: string;
          estabelecimento_id?: string;
          id?: string;
          motivo?: string;
          pedido_id?: string | null;
          produto_id?: string;
          quantidade?: number;
          responsavel_id?: string;
          saldo_anterior?: number;
          saldo_posterior?: number;
          tipo?: Database["public"]["Enums"]["tipo_movimentacao"];
          via_suporte?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "movimentacao_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimentacao_estabelecimento_id_pedido_id_fkey";
            columns: ["estabelecimento_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedido";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "movimentacao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "movimentacao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      pedido: {
        Row: {
          cotacao_id: string | null;
          criado_em: string;
          criado_por: string;
          enviado_fornecedor_canal: Database["public"]["Enums"]["canal_contato"] | null;
          enviado_fornecedor_em: string | null;
          enviado_fornecedor_por: string | null;
          estabelecimento_id: string;
          fornecedor_id: string;
          frete: number;
          id: string;
          recebido_em: string | null;
          recebido_por: string | null;
          status: Database["public"]["Enums"]["status_pedido"];
        };
        ComputedFields: never;
        Insert: {
          cotacao_id?: string | null;
          criado_em?: string;
          criado_por?: string;
          enviado_fornecedor_canal?: Database["public"]["Enums"]["canal_contato"] | null;
          enviado_fornecedor_em?: string | null;
          enviado_fornecedor_por?: string | null;
          estabelecimento_id: string;
          fornecedor_id: string;
          frete?: number;
          id?: string;
          recebido_em?: string | null;
          recebido_por?: string | null;
          status?: Database["public"]["Enums"]["status_pedido"];
        };
        Update: {
          cotacao_id?: string | null;
          criado_em?: string;
          criado_por?: string;
          enviado_fornecedor_canal?: Database["public"]["Enums"]["canal_contato"] | null;
          enviado_fornecedor_em?: string | null;
          enviado_fornecedor_por?: string | null;
          estabelecimento_id?: string;
          fornecedor_id?: string;
          frete?: number;
          id?: string;
          recebido_em?: string | null;
          recebido_por?: string | null;
          status?: Database["public"]["Enums"]["status_pedido"];
        };
        Relationships: [
          {
            foreignKeyName: "pedido_estabelecimento_id_cotacao_id_fkey";
            columns: ["estabelecimento_id", "cotacao_id"];
            isOneToOne: false;
            referencedRelation: "cotacao";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "pedido_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pedido_estabelecimento_id_fornecedor_id_fkey";
            columns: ["estabelecimento_id", "fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedor";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      preco_pago: {
        Row: {
          estabelecimento_id: string;
          fornecedor_id: string;
          id: string;
          movimentacao_id: string | null;
          pago_em: string;
          pedido_id: string | null;
          preco_unitario: number;
          produto_id: string;
          quantidade: number;
        };
        ComputedFields: never;
        Insert: {
          estabelecimento_id: string;
          fornecedor_id: string;
          id?: string;
          movimentacao_id?: string | null;
          pago_em?: string;
          pedido_id?: string | null;
          preco_unitario: number;
          produto_id: string;
          quantidade: number;
        };
        Update: {
          estabelecimento_id?: string;
          fornecedor_id?: string;
          id?: string;
          movimentacao_id?: string | null;
          pago_em?: string;
          pedido_id?: string | null;
          preco_unitario?: number;
          produto_id?: string;
          quantidade?: number;
        };
        Relationships: [
          {
            foreignKeyName: "preco_pago_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "preco_pago_estabelecimento_id_fornecedor_id_fkey";
            columns: ["estabelecimento_id", "fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedor";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "preco_pago_estabelecimento_id_movimentacao_id_fkey";
            columns: ["estabelecimento_id", "movimentacao_id"];
            isOneToOne: false;
            referencedRelation: "movimentacao";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "preco_pago_estabelecimento_id_pedido_id_fkey";
            columns: ["estabelecimento_id", "pedido_id"];
            isOneToOne: false;
            referencedRelation: "pedido";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "preco_pago_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "preco_pago_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      produto: {
        Row: {
          ativo: boolean;
          categoria_id: string | null;
          criado_em: string;
          estabelecimento_id: string;
          estoque_atual: number;
          estoque_minimo: number;
          id: string;
          local: string | null;
          nome: string;
          unidade: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          categoria_id?: string | null;
          criado_em?: string;
          estabelecimento_id: string;
          estoque_atual?: number;
          estoque_minimo?: number;
          id?: string;
          local?: string | null;
          nome: string;
          unidade: string;
        };
        Update: {
          ativo?: boolean;
          categoria_id?: string | null;
          criado_em?: string;
          estabelecimento_id?: string;
          estoque_atual?: number;
          estoque_minimo?: number;
          id?: string;
          local?: string | null;
          nome?: string;
          unidade?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_estabelecimento_id_categoria_id_fkey";
            columns: ["estabelecimento_id", "categoria_id"];
            isOneToOne: false;
            referencedRelation: "categoria";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "produto_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
      produto_custo: {
        Row: {
          atualizado_em: string;
          custo_unitario: number;
          estabelecimento_id: string;
          produto_id: string;
        };
        ComputedFields: never;
        Insert: {
          atualizado_em?: string;
          custo_unitario: number;
          estabelecimento_id: string;
          produto_id: string;
        };
        Update: {
          atualizado_em?: string;
          custo_unitario?: number;
          estabelecimento_id?: string;
          produto_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_custo_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "produto_custo_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      produto_fornecedor: {
        Row: {
          estabelecimento_id: string;
          fornecedor_id: string;
          produto_id: string;
        };
        ComputedFields: never;
        Insert: {
          estabelecimento_id: string;
          fornecedor_id: string;
          produto_id: string;
        };
        Update: {
          estabelecimento_id?: string;
          fornecedor_id?: string;
          produto_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_fornecedor_estabelecimento_id_fornecedor_id_fkey";
            columns: ["estabelecimento_id", "fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedor";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "produto_fornecedor_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "produto_fornecedor_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      resposta_fornecedor: {
        Row: {
          cotacao_fornecedor_id: string;
          cotacao_id: string;
          estabelecimento_id: string;
          frete: number;
          id: string;
          observacao: string | null;
          pedido_minimo: number | null;
          prazo_entrega_dias: number | null;
          respondido_em: string;
        };
        ComputedFields: never;
        Insert: {
          cotacao_fornecedor_id: string;
          cotacao_id: string;
          estabelecimento_id: string;
          frete?: number;
          id?: string;
          observacao?: string | null;
          pedido_minimo?: number | null;
          prazo_entrega_dias?: number | null;
          respondido_em?: string;
        };
        Update: {
          cotacao_fornecedor_id?: string;
          cotacao_id?: string;
          estabelecimento_id?: string;
          frete?: number;
          id?: string;
          observacao?: string | null;
          pedido_minimo?: number | null;
          prazo_entrega_dias?: number | null;
          respondido_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resposta_fornecedor_estabelecimento_id_cotacao_id_cotacao__fkey";
            columns: ["estabelecimento_id", "cotacao_id", "cotacao_fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "cotacao_fornecedor";
            referencedColumns: ["estabelecimento_id", "cotacao_id", "id"];
          },
        ];
      };
      sessao_suporte: {
        Row: {
          encerrada_em: string | null;
          estabelecimento_id: string;
          expira_em: string;
          id: string;
          iniciada_em: string;
          motivo: string;
          suporte_id: string;
        };
        ComputedFields: never;
        Insert: {
          encerrada_em?: string | null;
          estabelecimento_id: string;
          expira_em?: string;
          id?: string;
          iniciada_em?: string;
          motivo: string;
          suporte_id: string;
        };
        Update: {
          encerrada_em?: string | null;
          estabelecimento_id?: string;
          expira_em?: string;
          id?: string;
          iniciada_em?: string;
          motivo?: string;
          suporte_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sessao_suporte_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessao_suporte_suporte_id_fkey";
            columns: ["suporte_id"];
            isOneToOne: false;
            referencedRelation: "suporte_plataforma";
            referencedColumns: ["usuario_id"];
          },
        ];
      };
      solicitacao_reposicao: {
        Row: {
          criado_em: string;
          estabelecimento_id: string;
          id: string;
          observacao: string | null;
          produto_id: string;
          quantidade_sugerida: number | null;
          resolvido_em: string | null;
          resolvido_por: string | null;
          solicitado_por: string;
          status: Database["public"]["Enums"]["status_solicitacao"];
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          estabelecimento_id: string;
          id?: string;
          observacao?: string | null;
          produto_id: string;
          quantidade_sugerida?: number | null;
          resolvido_em?: string | null;
          resolvido_por?: string | null;
          solicitado_por?: string;
          status?: Database["public"]["Enums"]["status_solicitacao"];
        };
        Update: {
          criado_em?: string;
          estabelecimento_id?: string;
          id?: string;
          observacao?: string | null;
          produto_id?: string;
          quantidade_sugerida?: number | null;
          resolvido_em?: string | null;
          resolvido_por?: string | null;
          solicitado_por?: string;
          status?: Database["public"]["Enums"]["status_solicitacao"];
        };
        Relationships: [
          {
            foreignKeyName: "solicitacao_reposicao_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitacao_reposicao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "solicitacao_reposicao_estabelecimento_id_produto_id_fkey";
            columns: ["estabelecimento_id", "produto_id"];
            isOneToOne: false;
            referencedRelation: "produto_em_alerta";
            referencedColumns: ["estabelecimento_id", "id"];
          },
        ];
      };
      suporte_plataforma: {
        Row: {
          ativo: boolean;
          criado_em: string;
          nome: string;
          usuario_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          criado_em?: string;
          nome: string;
          usuario_id: string;
        };
        Update: {
          ativo?: boolean;
          criado_em?: string;
          nome?: string;
          usuario_id?: string;
        };
        Relationships: [];
      };
      usuario: {
        Row: {
          ativo: boolean;
          criado_em: string;
          estabelecimento_id: string;
          id: string;
          nome: string;
          perfil: Database["public"]["Enums"]["perfil"];
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          criado_em?: string;
          estabelecimento_id: string;
          id: string;
          nome: string;
          perfil: Database["public"]["Enums"]["perfil"];
        };
        Update: {
          ativo?: boolean;
          criado_em?: string;
          estabelecimento_id?: string;
          id?: string;
          nome?: string;
          perfil?: Database["public"]["Enums"]["perfil"];
        };
        Relationships: [
          {
            foreignKeyName: "usuario_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      produto_em_alerta: {
        Row: {
          categoria_id: string | null;
          estabelecimento_id: string;
          estoque_atual: number;
          estoque_minimo: number;
          id: string;
          nome: string;
          unidade: string;
        };
        ComputedFields: never;
        Insert: {
          categoria_id?: string | null;
          estabelecimento_id?: string | null;
          estoque_atual?: number | null;
          estoque_minimo?: number | null;
          id?: string | null;
          nome?: string | null;
          unidade?: string | null;
        };
        Update: {
          categoria_id?: string | null;
          estabelecimento_id?: string | null;
          estoque_atual?: number | null;
          estoque_minimo?: number | null;
          id?: string | null;
          nome?: string | null;
          unidade?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "produto_estabelecimento_id_categoria_id_fkey";
            columns: ["estabelecimento_id", "categoria_id"];
            isOneToOne: false;
            referencedRelation: "categoria";
            referencedColumns: ["estabelecimento_id", "id"];
          },
          {
            foreignKeyName: "produto_estabelecimento_id_fkey";
            columns: ["estabelecimento_id"];
            isOneToOne: false;
            referencedRelation: "estabelecimento";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      cancelar_pedido: { Args: { p_pedido_id: string }; Returns: undefined };
      criar_estabelecimento: { Args: { p_nome: string }; Returns: string };
      encerrar_sessao_suporte: { Args: { p_sessao_id: string }; Returns: undefined };
      iniciar_sessao_suporte: {
        Args: { p_estabelecimento_id: string; p_motivo: string };
        Returns: string;
      };
      obter_cotacao_publica: { Args: { p_token_hash: string }; Returns: Json };
      receber_pedido: { Args: { p_pedido_id: string }; Returns: undefined };
      registrar_envio_pedido: {
        Args: { p_canal: Database["public"]["Enums"]["canal_contato"]; p_pedido_id: string };
        Returns: string;
      };
      registrar_contagem: {
        Args: { p_motivo?: string; p_produto_id: string; p_quantidade_contada: number };
        Returns: string;
      };
      renovar_link_cotacao: {
        Args: { p_cotacao_fornecedor_id: string; p_token_hash: string };
        Returns: string;
      };
      salvar_fornecedor: {
        Args: {
          p_dados: Json;
          p_estabelecimento_id: string;
          p_id: string | null;
          p_produtos: string[];
        };
        Returns: string;
      };
      responder_cotacao_publica: {
        Args: {
          p_frete?: number;
          p_itens: Json;
          p_observacao?: string;
          p_pedido_minimo?: number;
          p_prazo_entrega_dias?: number;
          p_token_hash: string;
        };
        Returns: string;
      };
      restaurar_demonstracao: { Args: { p_estabelecimento_id: string }; Returns: undefined };
    };
    Enums: {
      canal_contato: "link" | "email" | "whatsapp";
      decisao_aprovacao: "aprovado" | "recusado";
      perfil: "gestor" | "equipe";
      status_cotacao: "rascunho" | "enviada" | "encerrada" | "cancelada";
      status_pedido: "aguardando_aprovacao" | "aprovado" | "recusado" | "recebido" | "cancelado";
      status_solicitacao: "aberta" | "atendida" | "recusada";
      tipo_movimentacao: "entrada" | "saida" | "ajuste";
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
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
  public: {
    Enums: {
      canal_contato: ["link", "email", "whatsapp"],
      decisao_aprovacao: ["aprovado", "recusado"],
      perfil: ["gestor", "equipe"],
      status_cotacao: ["rascunho", "enviada", "encerrada", "cancelada"],
      status_pedido: ["aguardando_aprovacao", "aprovado", "recusado", "recebido", "cancelado"],
      status_solicitacao: ["aberta", "atendida", "recusada"],
      tipo_movimentacao: ["entrada", "saida", "ajuste"],
    },
  },
} as const;
