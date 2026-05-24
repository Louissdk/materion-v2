import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usuariosRouter from "./usuarios";
import dashboardRouter from "./dashboard";
import occsRouter from "./occs";
import templatesRouter from "./templates";
import fornecedoresRouter from "./fornecedores";
import cnpjRouter from "./cnpj";
import materiaisRouter from "./materiais";
import almoxarifadoRouter from "./almoxarifado";
import movimentacaoRouter from "./movimentacao";
import consumoRouter from "./consumo";
import orcamentosRouter from "./orcamentos";
import pedidosRouter from "./pedidos";
import portalRouter from "./portal";
import financeiroRouter from "./financeiro";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/usuarios", usuariosRouter);
router.use("/dashboard", dashboardRouter);
router.use("/occs", occsRouter);
router.use("/templates", templatesRouter);
router.use("/fornecedores", fornecedoresRouter);
router.use("/cnpj", cnpjRouter);
router.use("/materiais", materiaisRouter);
router.use("/almoxarifado", almoxarifadoRouter);
router.use("/movimentacao", movimentacaoRouter);
router.use(consumoRouter);
router.use("/orcamentos", orcamentosRouter);
router.use("/pedidos-fabrica", pedidosRouter);
router.use("/portal", portalRouter);
router.use("/financeiro", financeiroRouter);
router.use("/occ-pagamentos", financeiroRouter);

export default router;
