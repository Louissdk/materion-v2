import {
  db, fornecedoresTable, materiaisTable, occsTable, occItensTable, occTimelineTable,
  templatesTable, setoresTable, usuariosTable, precoHistoricoTable,
  occPagamentosTable, orcamentosTable, orcamentoItensTable, pedidosFabricaTable, pedidoFabricaItensTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("🌱 Iniciando seed...");

  // Admin user
  const existingAdmin = await db.select().from(usuariosTable).where(eq(usuariosTable.username, "Henrique")).limit(1);
  if (existingAdmin.length === 0) {
    await db.insert(usuariosTable).values({
      nome: "Henrique", username: "Henrique",
      senha_hash: bcrypt.hashSync("777x333", 10),
      perfil: "Admin", ativo: true,
    });
    console.log("✓ Usuário admin criado");
  } else {
    await db.update(usuariosTable).set({ senha_hash: bcrypt.hashSync("777x333", 10) }).where(eq(usuariosTable.username, "Henrique"));
    console.log("✓ Usuário admin atualizado");
  }

  // Setores
  const setoresExist = await db.select().from(setoresTable).limit(1);
  if (setoresExist.length === 0) {
    const setoresData = [
      { codigo: "ALM-CENTRAL", nome: "Almoxarifado Central", descricao: "Armazenamento geral de materiais", responsavel: "Henrique" },
      { codigo: "DEP-ELET", nome: "Depósito Elétrico", descricao: "Componentes e materiais elétricos", responsavel: "Henrique" },
      { codigo: "DEP-HID", nome: "Depósito Hidráulico", descricao: "Componentes e materiais hidráulicos", responsavel: "Henrique" },
      { codigo: "FERR", nome: "Ferramentaria", descricao: "Ferramentas e equipamentos", responsavel: "Henrique" },
      { codigo: "EPI", nome: "Almoxarifado EPI", descricao: "Equipamentos de proteção individual", responsavel: "Henrique" },
    ];
    await db.insert(setoresTable).values(setoresData);
    console.log("✓ Setores criados");
  }

  // Fornecedores
  const fornExist = await db.select().from(fornecedoresTable).limit(1);
  if (fornExist.length === 0) {
    await db.insert(fornecedoresTable).values([
      { razao_social: "Elétrica Paulista Ltda", nome_fantasia: "ELÉTRICA", cnpj: "12.345.678/0001-90", email: "compras@eletrica.com.br", telefone: "(11) 9999-1111", cidade: "São Paulo", estado: "SP", ativo: true },
      { razao_social: "Hidrotec Suprimentos S/A", nome_fantasia: "HIDROTEC", cnpj: "23.456.789/0001-01", email: "vendas@hidrotec.com.br", telefone: "(11) 9999-2222", cidade: "Guarulhos", estado: "SP", ativo: true },
      { razao_social: "Ferramentais ABC Eireli", nome_fantasia: "FERR", cnpj: "34.567.890/0001-12", email: "ferramentais@abc.com.br", telefone: "(11) 9999-3333", cidade: "Santo André", estado: "SP", ativo: true },
      { razao_social: "EPI Safety Distribuidora", nome_fantasia: "EPI", cnpj: "45.678.901/0001-23", email: "epi@safety.com.br", telefone: "(11) 9999-4444", cidade: "São Bernardo", estado: "SP", ativo: true },
      { razao_social: "MRO Suprimentos Gerais Ltda", nome_fantasia: "MRO", cnpj: "56.789.012/0001-34", email: "mro@suprimentos.com.br", telefone: "(11) 9999-5555", cidade: "Osasco", estado: "SP", ativo: false },
    ]);
    console.log("✓ Fornecedores criados");
  }

  // Materiais
  const matExist = await db.select().from(materiaisTable).limit(1);
  if (matExist.length === 0) {
    const setores = await db.select().from(setoresTable);
    const setorId = (codigo: string) => setores.find(s => s.codigo === codigo)?.id ?? 1;

    await db.insert(materiaisTable).values([
      // Elétricos
      { codv2: "EL-001", nome: "Cabo Elétrico 2,5mm²", descricao: "Cabo flexível 2,5mm² 750V", categoria: "Elétrico", unidade: "m", estoque_atual: "150", estoque_minimo: "200", setor_id: setorId("DEP-ELET"), localizacao_setor: "Prateleira A-1", ativo: true },
      { codv2: "EL-002", nome: "Disjuntor 20A Bifásico", descricao: "Disjuntor termomagnético 20A 2P", categoria: "Elétrico", unidade: "un", estoque_atual: "8", estoque_minimo: "10", setor_id: setorId("DEP-ELET"), localizacao_setor: "Gaveta B-3", ativo: true },
      { codv2: "EL-003", nome: "Tomada 2P+T 20A", descricao: "Tomada de embutir 20A padrão NBR", categoria: "Elétrico", unidade: "un", estoque_atual: "25", estoque_minimo: "20", setor_id: setorId("DEP-ELET"), ativo: true },
      { codv2: "EL-004", nome: "Eletroduto Rígido 25mm", descricao: "Eletroduto de PVC rígido 25mm 3m", categoria: "Elétrico", unidade: "un", estoque_atual: "5", estoque_minimo: "15", setor_id: setorId("DEP-ELET"), ativo: true },
      // Hidráulicos
      { codv2: "HID-001", nome: "Tubo PVC 50mm PN10", descricao: "Tubo PVC rígido 50mm PN10 6m", categoria: "Hidráulico", unidade: "m", estoque_atual: "40", estoque_minimo: "50", setor_id: setorId("DEP-HID"), localizacao_setor: "Área C", ativo: true },
      { codv2: "HID-002", nome: "Joelho 90° PVC 50mm", descricao: "Joelho 90 graus PVC 50mm", categoria: "Hidráulico", unidade: "un", estoque_atual: "12", estoque_minimo: "20", setor_id: setorId("DEP-HID"), ativo: true },
      { codv2: "HID-003", nome: "Válvula Gaveta 2\"", descricao: "Válvula gaveta bronze 2 polegadas", categoria: "Hidráulico", unidade: "un", estoque_atual: "3", estoque_minimo: "5", setor_id: setorId("DEP-HID"), ativo: true },
      { codv2: "HID-004", nome: "Bomba d\'Água 1CV", descricao: "Bomba centrífuga monofásica 1CV", categoria: "Hidráulico", unidade: "un", estoque_atual: "1", estoque_minimo: "2", setor_id: setorId("DEP-HID"), ativo: true },
      // Ferramentas
      { codv2: "FERR-001", nome: "Chave de Fenda Cruz #2", descricao: "Chave Phillips #2 cabo isolado", categoria: "Ferramenta", unidade: "un", estoque_atual: "15", estoque_minimo: "10", setor_id: setorId("FERR"), ativo: true },
      { codv2: "FERR-002", nome: "Alicate Universal 8\"", descricao: "Alicate universal profissional 8 polegadas", categoria: "Ferramenta", unidade: "un", estoque_atual: "3", estoque_minimo: "5", setor_id: setorId("FERR"), ativo: true },
      { codv2: "FERR-003", nome: "Multímetro Digital", descricao: "Multímetro digital 6000 contagens", categoria: "Ferramenta", unidade: "un", estoque_atual: "2", estoque_minimo: "3", setor_id: setorId("FERR"), ativo: true },
      // EPIs
      { codv2: "EPI-001", nome: "Capacete de Segurança", descricao: "Capacete ABS aba frontal CA 31320", categoria: "EPI", unidade: "un", estoque_atual: "8", estoque_minimo: "10", setor_id: setorId("EPI"), ativo: true },
      { codv2: "EPI-002", nome: "Luva de Borracha Isolante", descricao: "Luva borracha classe 00 1000V", categoria: "EPI", unidade: "par", estoque_atual: "4", estoque_minimo: "8", setor_id: setorId("EPI"), ativo: true },
      { codv2: "EPI-003", nome: "Óculos de Proteção Incolor", descricao: "Óculos ampla visão CA 40190", categoria: "EPI", unidade: "un", estoque_atual: "12", estoque_minimo: "15", setor_id: setorId("EPI"), ativo: true },
      // Manutenção
      { codv2: "MAN-001", nome: "Óleo Lubrificante 20W50", descricao: "Óleo mineral 20W50 galão 5L", categoria: "Manutenção", unidade: "L", estoque_atual: "20", estoque_minimo: "10", setor_id: setorId("ALM-CENTRAL"), ativo: true },
    ]);
    console.log("✓ Materiais criados");
  }

  const forn = await db.select().from(fornecedoresTable);
  const fornId = (nome: string) => forn.find(f => f.nome_fantasia === nome || f.razao_social.includes(nome))?.id ?? forn[0]!.id;

  const mats = await db.select().from(materiaisTable);
  const matId = (codv2: string) => mats.find(m => m.codv2 === codv2)?.id;

  const admin = await db.select().from(usuariosTable).where(eq(usuariosTable.username, "Henrique")).limit(1);
  const adminId = admin[0]?.id ?? 1;

  // OCCs
  const occExist = await db.select().from(occsTable).limit(1);
  if (occExist.length === 0) {
    const now = new Date();
    const occsData = [
      { numero: "OCC-2026-0001", fornecedor_id: fornId("ELÉTRICA"), status: "Finalizada" as const, prioridade: "Normal" as const, observacoes: "Reposição de estoque elétrico — concluída", total_valor: "2450.00", created_by: adminId, data_entrega: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) },
      { numero: "OCC-2026-0002", fornecedor_id: fornId("HIDROTEC"), status: "Recebida" as const, prioridade: "Alta" as const, observacoes: "Material urgente para manutenção hidráulica", total_valor: "1875.50", created_by: adminId, data_entrega: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000) },
      { numero: "OCC-2026-0003", fornecedor_id: fornId("FERR"), status: "Em Rota" as const, prioridade: "Normal" as const, observacoes: "Ferramentas para oficina — em trânsito", total_valor: "3200.00", created_by: adminId, data_entrega: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000) },
      { numero: "OCC-2026-0004", fornecedor_id: fornId("EPI"), status: "Aprovada" as const, prioridade: "Alta" as const, observacoes: "EPIs para novos funcionários aprovada para compra", total_valor: "1560.00", created_by: adminId, data_entrega: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000) },
      { numero: "OCC-2026-0005", fornecedor_id: fornId("ELÉTRICA"), status: "Respondida" as const, prioridade: "Urgente" as const, observacoes: "Substituição de disjuntores queimados", total_valor: "890.00", created_by: adminId },
      { numero: "OCC-2026-0006", fornecedor_id: fornId("HIDROTEC"), status: "Em Negociação" as const, prioridade: "Normal" as const, observacoes: "Válvulas para linha de produção 3", total_valor: "4200.00", created_by: adminId },
      { numero: "OCC-2026-0007", fornecedor_id: fornId("FERR"), status: "Enviada" as const, prioridade: "Baixa" as const, observacoes: "Ferramentas de medição e calibração", total_valor: "0", created_by: adminId },
      { numero: "OCC-2026-0008", fornecedor_id: fornId("EPI"), status: "Rascunho" as const, prioridade: "Normal" as const, observacoes: "Capacetes, luvas e óculos reposição mensal", total_valor: "0", created_by: adminId },
      { numero: "OCC-2026-0009", fornecedor_id: fornId("ELÉTRICA"), status: "Comprada" as const, prioridade: "Alta" as const, observacoes: "Cabos para ampliação elétrica setor 2", total_valor: "5600.00", created_by: adminId, data_entrega: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
      { numero: "OCC-2026-0010", fornecedor_id: fornId("HIDROTEC"), status: "Em Produção" as const, prioridade: "Normal" as const, observacoes: "Tubulação nova linha produção", total_valor: "2100.00", created_by: adminId },
    ];

    for (const occ of occsData) {
      const [newOcc] = await db.insert(occsTable).values(occ).returning();
      await db.insert(occTimelineTable).values({ occ_id: newOcc!.id, status_novo: "Rascunho", usuario_id: adminId, usuario_nome: "Henrique" });
      if (occ.status !== "Rascunho") {
        await db.insert(occTimelineTable).values({ occ_id: newOcc!.id, status_anterior: "Rascunho", status_novo: occ.status, usuario_id: adminId, usuario_nome: "Henrique" });
      }
    }
    console.log("✓ OCCs criadas");

    const occs = await db.select().from(occsTable);
    const findOcc = (numero: string) => occs.find(o => o.numero === numero);

    // Items for OCC 1 (Finalizada)
    const occ1 = findOcc("OCC-2026-0001");
    if (occ1 && matId("EL-001") && matId("EL-002")) {
      await db.insert(occItensTable).values([
        { occ_id: occ1.id, material_id: matId("EL-001")!, codv2: "EL-001", nome_material: "Cabo Elétrico 2,5mm²", quantidade: "200", preco_unitario: "8.50", unidade: "m", subtotal: "1700.00" },
        { occ_id: occ1.id, material_id: matId("EL-002")!, codv2: "EL-002", nome_material: "Disjuntor 20A Bifásico", quantidade: "15", preco_unitario: "50.00", unidade: "un", subtotal: "750.00" },
      ]);
      await db.insert(precoHistoricoTable).values([
        { material_id: matId("EL-001")!, codv2: "EL-001", fornecedor_id: fornId("ELÉTRICA"), occ_id: occ1.id, preco: "8.50", quantidade: "200" },
        { material_id: matId("EL-002")!, codv2: "EL-002", fornecedor_id: fornId("ELÉTRICA"), occ_id: occ1.id, preco: "50.00", quantidade: "15" },
      ]);
      // Pagamentos para OCC1
      await db.insert(occPagamentosTable).values([
        { occ_id: occ1.id, descricao: "Parcela 1/2 - Entrada", valor: "1225.00", data_vencimento: new Date(2026, 1, 15), status: "Pago" as const, data_pagamento: new Date(2026, 1, 15) },
        { occ_id: occ1.id, descricao: "Parcela 2/2 - Final", valor: "1225.00", data_vencimento: new Date(2026, 2, 15), status: "Pago" as const, data_pagamento: new Date(2026, 2, 14) },
      ]);
    }

    // Items for OCC 2 (Recebida)
    const occ2 = findOcc("OCC-2026-0002");
    if (occ2 && matId("HID-001") && matId("HID-002")) {
      await db.insert(occItensTable).values([
        { occ_id: occ2.id, material_id: matId("HID-001")!, codv2: "HID-001", nome_material: "Tubo PVC 50mm PN10", quantidade: "100", preco_unitario: "12.50", unidade: "m", subtotal: "1250.00" },
        { occ_id: occ2.id, material_id: matId("HID-002")!, codv2: "HID-002", nome_material: "Joelho 90° PVC 50mm", quantidade: "25", preco_unitario: "25.02", unidade: "un", subtotal: "625.50" },
      ]);
      await db.insert(precoHistoricoTable).values([
        { material_id: matId("HID-001")!, codv2: "HID-001", fornecedor_id: fornId("HIDROTEC"), occ_id: occ2.id, preco: "12.50", quantidade: "100" },
        { material_id: matId("HID-002")!, codv2: "HID-002", fornecedor_id: fornId("HIDROTEC"), occ_id: occ2.id, preco: "25.02", quantidade: "25" },
      ]);
      await db.insert(occPagamentosTable).values([
        { occ_id: occ2.id, descricao: "Pagamento à vista", valor: "1875.50", data_vencimento: new Date(2026, 4, 20), status: "Pendente" as const },
      ]);
    }

    // Items for OCC 3 (Em Rota)
    const occ3 = findOcc("OCC-2026-0003");
    if (occ3 && matId("FERR-001") && matId("FERR-002")) {
      await db.insert(occItensTable).values([
        { occ_id: occ3.id, material_id: matId("FERR-001")!, codv2: "FERR-001", nome_material: "Chave de Fenda Cruz #2", quantidade: "20", preco_unitario: "25.00", unidade: "un", subtotal: "500.00" },
        { occ_id: occ3.id, material_id: matId("FERR-002")!, codv2: "FERR-002", nome_material: "Alicate Universal 8\"", quantidade: "10", preco_unitario: "120.00", unidade: "un", subtotal: "1200.00" },
        { occ_id: occ3.id, material_id: matId("FERR-003")!, codv2: "FERR-003", nome_material: "Multímetro Digital", quantidade: "5", preco_unitario: "300.00", unidade: "un", subtotal: "1500.00" },
      ]);
      await db.insert(occPagamentosTable).values([
        { occ_id: occ3.id, descricao: "30 dias", valor: "1600.00", data_vencimento: new Date(2026, 5, 10), status: "Pendente" as const },
        { occ_id: occ3.id, descricao: "60 dias", valor: "1600.00", data_vencimento: new Date(2026, 6, 10), status: "Pendente" as const },
      ]);
    }

    // Items for OCC 4 (Aprovada)
    const occ4 = findOcc("OCC-2026-0004");
    if (occ4 && matId("EPI-001")) {
      await db.insert(occItensTable).values([
        { occ_id: occ4.id, material_id: matId("EPI-001")!, codv2: "EPI-001", nome_material: "Capacete de Segurança", quantidade: "20", preco_unitario: "45.00", unidade: "un", subtotal: "900.00" },
        { occ_id: occ4.id, material_id: matId("EPI-002")!, codv2: "EPI-002", nome_material: "Luva de Borracha Isolante", quantidade: "15", preco_unitario: "28.00", unidade: "par", subtotal: "420.00" },
        { occ_id: occ4.id, material_id: matId("EPI-003")!, codv2: "EPI-003", nome_material: "Óculos de Proteção", quantidade: "20", preco_unitario: "12.00", unidade: "un", subtotal: "240.00" },
      ]);
    }

    // Items for OCC 9 (Comprada)
    const occ9 = findOcc("OCC-2026-0009");
    if (occ9 && matId("EL-001")) {
      await db.insert(occItensTable).values([
        { occ_id: occ9.id, material_id: matId("EL-001")!, codv2: "EL-001", nome_material: "Cabo Elétrico 2,5mm²", quantidade: "500", preco_unitario: "8.20", unidade: "m", subtotal: "4100.00" },
        { occ_id: occ9.id, material_id: matId("EL-004")!, codv2: "EL-004", nome_material: "Eletroduto Rígido 25mm", quantidade: "50", preco_unitario: "30.00", unidade: "un", subtotal: "1500.00" },
      ]);
      await db.insert(occPagamentosTable).values([
        { occ_id: occ9.id, descricao: "30/60/90 dias — Parcela 1", valor: "1866.67", data_vencimento: new Date(2026, 5, 15), status: "Pendente" as const },
        { occ_id: occ9.id, descricao: "30/60/90 dias — Parcela 2", valor: "1866.67", data_vencimento: new Date(2026, 6, 15), status: "Pendente" as const },
        { occ_id: occ9.id, descricao: "30/60/90 dias — Parcela 3", valor: "1866.66", data_vencimento: new Date(2026, 7, 15), status: "Pendente" as const },
      ]);
    }
  }

  // Orçamentos
  const orcExist = await db.select().from(orcamentosTable).limit(1);
  if (orcExist.length === 0) {
    const now = new Date();
    const orc1Data = { numero: "ORC-2026-0001", titulo: "Cotação Elétrica Q2/2026", fornecedor_id: fornId("ELÉTRICA"), status: "Respondido" as const, data_cotacao: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000), data_validade: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), total_valor: "3200.00", prazo_entrega_dias: 7, condicao_pagamento: "30 dias", created_by: adminId };
    const [orc1] = await db.insert(orcamentosTable).values(orc1Data).returning();

    const orc2Data = { numero: "ORC-2026-0002", titulo: "Cotação EPI Mensal Maio", fornecedor_id: fornId("EPI"), status: "Aprovado" as const, data_cotacao: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000), data_validade: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000), total_valor: "1560.00", prazo_entrega_dias: 5, condicao_pagamento: "À vista", notas_internas: "Aprovado pelo gestor — aguardando abertura de OCC", created_by: adminId };
    const [orc2] = await db.insert(orcamentosTable).values(orc2Data).returning();

    const orc3Data = { numero: "ORC-2026-0003", titulo: "Cotação Hidráulica Emergencial", fornecedor_id: fornId("HIDROTEC"), status: "Rascunho" as const, data_cotacao: new Date(), data_validade: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), total_valor: "0", created_by: adminId };
    const [orc3] = await db.insert(orcamentosTable).values(orc3Data).returning();

    if (orc1 && matId("EL-001")) {
      await db.insert(orcamentoItensTable).values([
        { orcamento_id: orc1.id, material_id: matId("EL-001"), codv2: "EL-001", descricao_item: "Cabo Elétrico 2,5mm²", quantidade: "300", unidade: "m", preco_unitario: "8.20", subtotal: "2460.00" },
        { orcamento_id: orc1.id, material_id: matId("EL-002"), codv2: "EL-002", descricao_item: "Disjuntor 20A Bifásico", quantidade: "10", unidade: "un", preco_unitario: "52.00", subtotal: "520.00" },
        { orcamento_id: orc1.id, material_id: matId("EL-003"), codv2: "EL-003", descricao_item: "Tomada 2P+T 20A", quantidade: "20", unidade: "un", preco_unitario: "11.00", subtotal: "220.00" },
      ]);
    }
    if (orc2 && matId("EPI-001")) {
      await db.insert(orcamentoItensTable).values([
        { orcamento_id: orc2.id, material_id: matId("EPI-001"), codv2: "EPI-001", descricao_item: "Capacete de Segurança", quantidade: "20", unidade: "un", preco_unitario: "45.00", subtotal: "900.00" },
        { orcamento_id: orc2.id, material_id: matId("EPI-002"), codv2: "EPI-002", descricao_item: "Luva Borracha Isolante", quantidade: "15", unidade: "par", preco_unitario: "28.00", subtotal: "420.00" },
        { orcamento_id: orc2.id, material_id: matId("EPI-003"), codv2: "EPI-003", descricao_item: "Óculos de Proteção", quantidade: "20", unidade: "un", preco_unitario: "12.00", subtotal: "240.00" },
      ]);
    }
    if (orc3 && matId("HID-003")) {
      await db.insert(orcamentoItensTable).values([
        { orcamento_id: orc3.id, material_id: matId("HID-003"), codv2: "HID-003", descricao_item: "Válvula Gaveta 2\"", quantidade: "10", unidade: "un", preco_unitario: "0", subtotal: "0" },
        { orcamento_id: orc3.id, material_id: matId("HID-004"), codv2: "HID-004", descricao_item: "Bomba d'Água 1CV", quantidade: "2", unidade: "un", preco_unitario: "0", subtotal: "0" },
      ]);
    }
    console.log("✓ Orçamentos criados");
  }

  // Pedidos de Fábrica
  const pedExist = await db.select().from(pedidosFabricaTable).limit(1);
  if (pedExist.length === 0) {
    const now = new Date();
    const pedidos = [
      { numero: "PF-2026-0001", setor_solicitante: "Produção", solicitante_nome: "João Silva", status: "Pendente" as const, prioridade: "Alta" as const, observacoes: "Falta de luvas isolantes para linha de alta tensão", data_necessaria: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), created_by: adminId },
      { numero: "PF-2026-0002", setor_solicitante: "Manutenção", solicitante_nome: "Carlos Pereira", status: "Em Análise" as const, prioridade: "Urgente" as const, observacoes: "Multímetro quebrou, necessário para manutenção preventiva", data_necessaria: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000), created_by: adminId },
      { numero: "PF-2026-0003", setor_solicitante: "Elétrica", solicitante_nome: "Ana Rodrigues", status: "Aprovado" as const, prioridade: "Normal" as const, observacoes: "Reposição de cabos para novos painéis", data_necessaria: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), created_by: adminId },
      { numero: "PF-2026-0004", setor_solicitante: "Hidráulica", solicitante_nome: "Roberto Costa", status: "Em Compra" as const, prioridade: "Alta" as const, observacoes: "Joelhos para reformulação da linha 2", data_necessaria: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000), created_by: adminId },
      { numero: "PF-2026-0005", setor_solicitante: "Segurança", solicitante_nome: "Fernanda Lima", status: "Recebido" as const, prioridade: "Normal" as const, observacoes: "EPIs para admissão de 5 novos funcionários", data_necessaria: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000), created_by: adminId },
    ];

    for (const ped of pedidos) {
      const [newPed] = await db.insert(pedidosFabricaTable).values(ped).returning();
      // Add items to some pedidos
      if (ped.numero === "PF-2026-0001" && matId("EPI-002")) {
        await db.insert(pedidoFabricaItensTable).values([
          { pedido_fabrica_id: newPed!.id, material_id: matId("EPI-002"), codv2: "EPI-002", descricao_item: "Luva de Borracha Isolante", quantidade: "10", unidade: "par", justificativa: "Luvas antigas danificadas" },
        ]);
      }
      if (ped.numero === "PF-2026-0002" && matId("FERR-003")) {
        await db.insert(pedidoFabricaItensTable).values([
          { pedido_fabrica_id: newPed!.id, material_id: matId("FERR-003"), codv2: "FERR-003", descricao_item: "Multímetro Digital", quantidade: "2", unidade: "un", justificativa: "Reparo não viável economicamente" },
        ]);
      }
      if (ped.numero === "PF-2026-0003" && matId("EL-001")) {
        await db.insert(pedidoFabricaItensTable).values([
          { pedido_fabrica_id: newPed!.id, material_id: matId("EL-001"), codv2: "EL-001", descricao_item: "Cabo Elétrico 2,5mm²", quantidade: "100", unidade: "m" },
          { pedido_fabrica_id: newPed!.id, material_id: matId("EL-004"), codv2: "EL-004", descricao_item: "Eletroduto Rígido 25mm", quantidade: "20", unidade: "un" },
        ]);
      }
    }
    console.log("✓ Pedidos de Fábrica criados");
  }

  // Templates
  const templExist = await db.select().from(templatesTable).limit(1);
  if (templExist.length === 0) {
    const el1 = matId("EL-001"); const el2 = matId("EL-002"); const el3 = matId("EL-003");
    const epi1 = matId("EPI-001"); const epi2 = matId("EPI-002"); const epi3 = matId("EPI-003");
    const hid1 = matId("HID-001"); const hid2 = matId("HID-002");

    await db.insert(templatesTable).values([
      {
        nome: "Reposição Elétrica Padrão",
        descricao: "Template para reposição periódica de materiais elétricos essenciais",
        tipo: "Recorrente",
        favorito: true,
        fornecedor_id: fornId("ELÉTRICA"),
        itens: [
          ...(el1 ? [{ material_id: el1, codv2: "EL-001", nome_material: "Cabo Elétrico 2,5mm²", quantidade: 100, unidade: "m", preco_unitario: 8.5 }] : []),
          ...(el2 ? [{ material_id: el2, codv2: "EL-002", nome_material: "Disjuntor 20A Bifásico", quantidade: 10, unidade: "un", preco_unitario: 50.0 }] : []),
          ...(el3 ? [{ material_id: el3, codv2: "EL-003", nome_material: "Tomada 2P+T 20A", quantidade: 20, unidade: "un", preco_unitario: 15.0 }] : []),
        ],
        created_by: adminId,
      },
      {
        nome: "Kit EPI Mensal",
        descricao: "Reposição mensal de equipamentos de proteção individual",
        tipo: "Recorrente",
        favorito: true,
        fornecedor_id: fornId("EPI"),
        itens: [
          ...(epi1 ? [{ material_id: epi1, codv2: "EPI-001", nome_material: "Capacete de Segurança", quantidade: 5, unidade: "un", preco_unitario: 45.0 }] : []),
          ...(epi2 ? [{ material_id: epi2, codv2: "EPI-002", nome_material: "Luva de Borracha Isolante", quantidade: 10, unidade: "par", preco_unitario: 28.0 }] : []),
          ...(epi3 ? [{ material_id: epi3, codv2: "EPI-003", nome_material: "Óculos de Proteção Incolor", quantidade: 10, unidade: "un", preco_unitario: 12.0 }] : []),
        ],
        created_by: adminId,
      },
      {
        nome: "Reposição Hidráulica",
        descricao: "Template para manutenção hidráulica periódica",
        tipo: "Periódico",
        favorito: false,
        fornecedor_id: fornId("HIDROTEC"),
        itens: [
          ...(hid1 ? [{ material_id: hid1, codv2: "HID-001", nome_material: "Tubo PVC 50mm PN10", quantidade: 50, unidade: "m", preco_unitario: 12.5 }] : []),
          ...(hid2 ? [{ material_id: hid2, codv2: "HID-002", nome_material: "Joelho 90° PVC 50mm", quantidade: 20, unidade: "un", preco_unitario: 25.0 }] : []),
        ],
        created_by: adminId,
      },
      {
        nome: "Manutenção Emergencial",
        descricao: "Template para compras urgentes de manutenção — preencher itens conforme necessidade",
        tipo: "Urgente",
        favorito: false,
        itens: [],
        created_by: adminId,
      },
    ]);
    console.log("✓ Templates criados");
  }

  console.log("✅ Seed concluído com sucesso!");
  process.exit(0);
}

seed().catch(err => { console.error("❌ Erro no seed:", err); process.exit(1); });
