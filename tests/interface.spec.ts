import { test,expect,type Page } from "@playwright/test";
const future=()=>new Date(Date.now()+259200000).toISOString();
function context(role="CLIENTE"){return {role,name:"Empresa Aurora",email:"aurora@example.com",active:true,simulationEnabled:true,subscription:{tier:"TRIAL" as "TRIAL"|"PRO",whatsappLimit:1,gmailLimit:1,upgradePriceCents:9990,currency:"BRL"},account:role==="ADMINISTRADOR"?null:{id:7,nome:"Aurora",brandName:"Aurora",logo:"",primaryColor:"#315fe8",accentColor:"#35cda0",createdAt:new Date().toISOString(),trialEndsAt:future(),paidUntil:null as string|null,professional:false,suspended:false},instances:[{id:1,name:"vendas"}],mailboxes:[{id:1,name:"Financeiro",email:"financeiro@example.com",verified:true}],users:[{id:1,name:"Ana",email:"ana@example.com",active:true}]};}
async function seed(page:Page,role="CLIENTE"){await page.addInitScript(role=>{localStorage.setItem("token","test-token");localStorage.setItem("refreshToken","test-refresh");localStorage.setItem("userType",role);},role);}

test("landing, cadastro sem caracteres corrompidos e campos com uma unica borda",async({page})=>{
 await page.goto("/");await expect(page.getByRole("heading",{name:/Mais conexões/})).toBeVisible();await page.getByRole("link",{name:"Experimente por 3 dias"}).click();await expect(page).toHaveURL(/register$/);await expect(page.getByText("Já tem acesso?")).toBeVisible();
 for(const input of await page.locator(".input-with-icon input").all()){await expect(input).toHaveCSS("border-top-width","0px");await input.focus();await expect(input).toHaveCSS("outline-style","none");}
 await page.getByRole("button",{name:"Tema claro",exact:true}).click();await expect(page.locator(".input-with-icon").first()).toHaveCSS("background-color","rgb(255, 255, 255)");await page.screenshot({path:"test-results/register-single-border.png",fullPage:true});
 let body:unknown;await page.route("**/api/auth/register",async route=>{body=route.request().postDataJSON();await route.fulfill({status:201,json:{id:7,tipo:"CLIENTE"}});});await page.getByLabel("E-mail",{exact:true}).fill("aurora@example.com");await page.getByLabel("Senha",{exact:true}).fill("senha123");await page.getByLabel("Confirmar senha").fill("senha123");await page.getByRole("button",{name:"Criar minha conta"}).click();await expect(page).toHaveURL(/login$/);expect(body).toEqual({nome:"aurora",email:"aurora@example.com",senha:"senha123"});
 await page.goto("/");await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:"test-results/landing-desktop.png",fullPage:true});await page.setViewportSize({width:390,height:844});await page.screenshot({path:"test-results/landing-mobile.png",fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("administrador gerencia empresas sem menu operacional em desktop e mobile", async ({ page }) => {
 const companies = { items: [{ id: 7, nome: "Aurora", email: "aurora@example.test", trialEndsAt: future(), paidUntil: null, suspended: false, instances: 3, gmails: 2, users: 5 }], total: 1, page: 0, size: 20 };
 await seed(page, "ADMINISTRADOR");
 await page.route("**/api/platform/clients/summary", route => route.fulfill({json:{total:1,active:1,subscribed:0,pending:1,instances:3,mailboxes:2,members:5}}));
 await page.route("**/api/platform/clients/page?*", route => route.fulfill({json:companies}));
 await page.goto("/app");
 await expect(page).toHaveURL(/admin\/dashboard$/);
 await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
 await expect(page.getByLabel("Empresas ativas na carteira")).toHaveAttribute("value", "1");
 await expect(page.locator(".panel-portfolio")).toHaveCSS("background-color", "rgb(20, 33, 61)");
 await expect(page.locator(".admin-sidebar")).toHaveCSS("background-color", "rgb(20, 33, 61)");
 const navigation = page.getByRole("navigation", { name: "Navegação administrativa" });
 for (const label of ["Contemplados", "Baixas pendentes", "Disparo manual", "Meu espaço"]) {
  await expect(navigation.getByRole("link", { name: label, exact: true })).toHaveCount(0);
 }
 await navigation.getByRole("link", { name: "Empresas clientes" }).click();
 await expect(page.getByRole("link", { name: "Ver detalhes de Aurora" })).toHaveAttribute("href", "/admin/empresas/7");
 await page.setViewportSize({width: 360, height: 800});
 await page.getByRole("button", {name:"Abrir menu"}).click();
 const currentLink = navigation.getByRole("link", {name:"Empresas clientes"});
 await expect(currentLink).toHaveAttribute("aria-current", "page");
 await page.keyboard.press("Tab");
 await page.keyboard.press("Tab");
 await expect(currentLink).toBeFocused();
 await expect(currentLink).toHaveCSS("outline-style", "solid");
 await page.keyboard.press("Escape");
 await expect(page.getByRole("button", {name:"Abrir menu"})).toBeFocused();
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("menu consistente, responsividade e tema escuro",async({page})=>{
 test.setTimeout(90000);await seed(page);await page.route("**/api/platform/**",route=>route.fulfill({json:route.request().url().includes("/status")?{instanceName:"vendas",state:"open",qrCode:null}:context()}));
 for(const width of [1440,768,360,320]){await page.setViewportSize({width,height:950});for(const path of ["/app","/app/integracoes","/app/widget","/app/whatsapp","/app/gmail","/app/equipe","/app/marca","/app/assinatura","/app/perfil","/app/upgrade"]){await page.goto(path);await expect(page.locator(".workspace-heading h1")).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${path} ${width}`).toBe(true);expect(await page.locator("body").innerText()).not.toMatch(/Ã[£§¡©ª³]|Â·/);}}
 await page.setViewportSize({width:1440,height:800});await page.goto("/app");await expect(page.getByRole("heading",{name:"Uso do seu plano"})).toBeVisible();await expect(page.locator(".workspace-topbar").getByText("Titular da conta")).toHaveCount(0);await expect(page.locator(".workspace-account").getByRole("button",{name:"Sair",exact:true})).toBeVisible();
 const before=await page.locator(".workspace-account").boundingBox();await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));const after=await page.locator(".workspace-account").boundingBox();expect(Math.abs(before!.y-after!.y)).toBeLessThan(2);expect(after!.y+after!.height).toBeLessThanOrEqual(800);await page.goto("/app/integracoes");await expect(page.getByRole("heading",{name:"Central de integrações."})).toBeVisible();await expect(page.getByRole("heading",{name:"Uso do seu plano"})).toHaveCount(0);
 await page.setViewportSize({width:390,height:844});await page.goto("/app");await page.screenshot({path:"test-results/workspace-overview-mobile.png",fullPage:true});await page.goto("/app/whatsapp");await page.getByRole("button",{name:"Abrir menu"}).click();await page.getByRole("navigation").getByRole("link",{name:"Canais internos",exact:true}).focus();await page.keyboard.press("Escape");await expect(page.getByRole("button",{name:"Abrir menu"})).toBeFocused();await page.getByRole("button",{name:"Abrir menu"}).click();await page.getByRole("navigation").getByRole("link",{name:"Canais internos",exact:true}).click();await page.getByRole("button",{name:"Abrir menu"}).click();await expect(page.getByRole("navigation").getByRole("link",{name:"WhatsApp",exact:true})).toBeVisible();await page.screenshot({path:"test-results/workspace-mobile.png",fullPage:true});await page.setViewportSize({width:1440,height:1000});await page.goto("/app");await page.screenshot({path:"test-results/workspace-desktop.png",fullPage:true});await page.getByRole("button",{name:"Tema escuro",exact:true}).click();await page.screenshot({path:"test-results/workspace-dark.png",fullPage:true});
});

test("WhatsApp desconecta, reconecta por QR e adiciona outra instancia",async({page})=>{
 await seed(page);const c=context();c.subscription={...c.subscription,tier:"PRO",whatsappLimit:3,gmailLimit:2};c.account!.professional=true;c.account!.paidUntil=future();let state="open";let qrCalls=0;
 await page.route("**/api/platform/**",async route=>{const url=route.request().url();if(url.includes("/context"))return route.fulfill({json:c});if(url.includes("/disconnect")){state="close";return route.fulfill({status:204});}if(url.includes("/qr")){qrCalls++;state=qrCalls>=3?"open":"connecting";return route.fulfill({json:{instanceName:"vendas",state,qrCode:state==="open"?null:`data:image/png;base64,${qrCalls===1?"iVBORw0KGgo=":"dGVzdA=="}`}});}if(url.includes("/status")){if(state==="connecting")state="open";return route.fulfill({json:{instanceName:"vendas",state,qrCode:null}});}if(url.endsWith("/instances")&&route.request().method()==="POST"){expect(route.request().postDataJSON()).toEqual({name:"suporte"});c.instances.push({id:2,name:"suporte"});return route.fulfill({status:201,json:c.instances[1]});}return route.fulfill({json:{}});});
 await page.goto("/app/whatsapp");await expect(page.getByText("Seu WhatsApp está conectado.")).toBeVisible();page.on("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Desconectar",exact:true}).click();await expect(page.getByText("Desconectado",{exact:true}).first()).toBeVisible();await page.getByRole("button",{name:"Gerar QR Code",exact:true}).click();await expect(page.getByRole("img",{name:"QR Code de vendas"})).toBeVisible();await expect(page.getByRole("img",{name:"QR Code de vendas"})).toHaveAttribute("src","data:image/png;base64,dGVzdA==",{timeout:10000});await expect(page.getByText("Seu WhatsApp está conectado.")).toBeVisible({timeout:15000});await page.getByLabel("Nome do novo WhatsApp").fill("suporte");await page.getByRole("button",{name:"Adicionar WhatsApp"}).click();await expect(page.getByRole("button",{name:/suporte/})).toBeVisible();await page.screenshot({path:"test-results/whatsapp-multiple.png",fullPage:true});
});

test("a prévia da marca fica acima dos campos e só aplica ao salvar", async ({ page }) => {
 await seed(page);
 const c = context();
 let saved: unknown;
 await page.route("**/api/platform/**", async route => {
  if (route.request().url().endsWith("/brand")) {
   const brand = route.request().postDataJSON();
   saved = brand;
   Object.assign(c.account!, { brandName: brand.name, primaryColor: brand.primary, accentColor: brand.accent });
   return route.fulfill({ status: 204 });
  }
  return route.fulfill({ json: c });
 });
 await page.goto("/app/marca");
 const menu = page.locator(".workspace-sidebar");
 const topbar = page.locator(".workspace-topbar");
 const oldMenu = await menu.evaluate(node => getComputedStyle(node).backgroundImage);
 const oldTopbar = await topbar.evaluate(node => getComputedStyle(node).backgroundColor);
 const preview = page.getByRole("region", { name: "Prévia da marca" });
 const editor = page.locator(".brand-settings-card");
 await expect(page.locator(".brand-settings-card")).toHaveCount(1);
 await expect(editor.locator(".brand-live-preview")).toBeVisible();
 await expect(editor.locator(".brand-editor-form")).toBeVisible();
 await expect(preview).toBeVisible();
 await expect(page.getByLabel("Nome da marca")).toHaveValue("Aurora");
 const save = page.getByRole("button", { name: "Salvar identidade" });
 await expect(save).toBeDisabled();
 await page.setViewportSize({ width: 1440, height: 900 });
 const previewBox = await preview.boundingBox();
 const controlsBox = await editor.locator(".brand-editor-form").boundingBox();
 expect(previewBox!.x + previewBox!.width).toBeLessThan(controlsBox!.x);
 expect(controlsBox!.y).toBeLessThan(900);
 await page.getByLabel("Nome da marca").fill("Rascunho");
 await page.getByRole("button", { name: "Azul-escuro e azul-claro" }).click();
 await expect(preview).toContainText("Rascunho");
 await expect(preview).toHaveCSS("--tenant-accent", "#8fc8ff");
 await expect(topbar).toHaveCSS("background-color", oldTopbar);
 expect(saved).toBeUndefined();

 await page.setViewportSize({ width: 320, height: 680 });
 expect(await editor.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await page.getByLabel("Nome da marca").fill("Nova Marca");
 await page.getByLabel("Logo da empresa").setInputFiles({name:"logo.png",mimeType:"image/png",buffer:Buffer.from("logo")});
 await expect(page.getByLabel("Cor principal")).toBeVisible();
 await expect(page.getByLabel("Cor principal")).toHaveCSS("height", "52px");
 await page.getByRole("button", { name: "Azul-escuro e azul-claro" }).click();
 await expect(preview.locator("img[alt='Prévia do logo']")).toHaveAttribute("src", "data:image/png;base64,bG9nbw==");
 await save.click();
 await expect(page.locator(".workspace-sidebar .workspace-brand")).toContainText("Nova Marca");
 expect(saved).toMatchObject({ name: "Nova Marca", logo: "data:image/png;base64,bG9nbw==", primary: "#142d54", accent: "#8fc8ff" });
 await page.goto("/app");
 await expect(page.getByRole("heading", { name: "Visão geral", exact: true })).toBeVisible();
 await expect(page.locator(".workspace")).toHaveCSS("--tenant-accent", "#8fc8ff");
 await expect(menu).not.toHaveCSS("background-image", oldMenu);
 await expect(topbar).not.toHaveCSS("background-color", oldTopbar);
});
for(const method of ["PIX","CARD"] as const) test(`upgrade por ${method} mantem 1+1 ate confirmar e libera 3+2`,async({page})=>{
 await seed(page);const c=context();let confirmed=false;let opened=false;
 const order={id:"order-"+method,paymentMethod:method,status:"PENDING",amountCents:9990,currency:"BRL",expiresAt:future(),paidAt:null,simulation:true,pixCode:method==="PIX"?"SIMULACAO-SEM-VALOR-PIX-order":null};
 await page.route("**/api/platform/**",async route=>{const url=route.request().url();if(url.endsWith("/confirm")){confirmed=true;c.active=true;c.subscription={...c.subscription,tier:"PRO",whatsappLimit:3,gmailLimit:2};c.account!.professional=true;c.account!.paidUntil=future();return route.fulfill({json:{...order,status:"PAID"}});}if(url.endsWith("/checkout")){opened=true;expect(route.request().postDataJSON()).toEqual({paymentMethod:method});return route.fulfill({status:201,json:order});}if(url.includes("/status"))return route.fulfill({json:{instanceName:"vendas",state:"open",qrCode:null}});return route.fulfill({json:c});});
 await page.goto(method==="PIX"?"/app/whatsapp":"/app/gmail");await expect(page.getByLabel(method==="PIX"?"Nome do novo WhatsApp":"E-mail Gmail")).toHaveCount(0);await page.getByRole("link",{name:method==="PIX"?"Liberar mais WhatsApps":"Liberar mais Gmails"}).click();await expect(page).toHaveURL(/upgrade/);await expect(page.getByText("3 WhatsApps + 2 Gmails",{exact:true})).toBeVisible();
 if(method==="CARD")await page.getByRole("button",{name:/Cartão de crédito/}).click();await page.getByRole("button",{name:method==="PIX"?"Continuar com Pix":"Continuar com cartão"}).click();expect(opened).toBe(true);expect(confirmed).toBe(false);expect(c.subscription.whatsappLimit).toBe(1);expect(c.subscription.gmailLimit).toBe(1);
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:`test-results/checkout-${method}.png`,fullPage:true});await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/checkout-${method}-mobile.png`,fullPage:true});
 await page.getByRole("button",{name:method==="PIX"?"Confirmar Pix de teste":"Simular pagamento com cartão"}).click();await expect(page.getByRole("heading",{name:"Mais espaço para suas conexões."})).toBeVisible();expect(confirmed).toBe(true);await page.getByRole("link",{name:"Voltar e adicionar conexão"}).click();await expect(page.getByLabel(method==="PIX"?"Nome do novo WhatsApp":"E-mail Gmail")).toBeVisible();
});

test("menu fixo ocupa a janela e rodape nao sobe ao rolar",async({page})=>{
 await seed(page);await page.route("**/api/platform/**",route=>route.fulfill({json:context()}));
 for(const width of [1440,390]) {
  await page.setViewportSize({width,height:800});await page.goto("/app/upgrade");await expect(page.getByRole("heading",{name:"Mais canais. Mais possibilidades."})).toBeVisible();
  if(width===390)await page.getByRole("button",{name:"Abrir menu"}).click();
  const sidebar=page.locator(".workspace-sidebar");const footer=page.locator(".workspace-account");
  const before=await footer.boundingBox();expect((await sidebar.boundingBox())!.y).toBe(0);
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  const after=await footer.boundingBox();expect(Math.abs(before!.y-after!.y)).toBeLessThan(2);expect(after!.y+after!.height).toBeLessThanOrEqual(800);
  expect((await sidebar.boundingBox())!.height).toBe(800);
  await page.screenshot({path:`test-results/fixed-sidebar-${width}.png`});
 }
});

test("retorno do Stripe só mostra plano ativo depois da confirmação do backend", async ({ page }) => {
  await seed(page);
  const c = { ...context(), stripeEnabled: true, simulationEnabled: false, stripeMonthlyPriceCents: 9990 };
  let confirmations = 0;
  await page.route("**/api/platform/**", route => {
    if (new URL(route.request().url()).pathname.endsWith("/subscription/refresh")) {
      confirmations++;
      if (confirmations === 1) return route.fulfill({ json: { active: false, status: "unpaid" } });
      c.subscription = { ...c.subscription, tier: "PRO", whatsappLimit: 3, gmailLimit: 2 };
      c.account!.paidUntil = future();
      return route.fulfill({ json: { active: true, status: "active" } });
    }
    return route.fulfill({ json: c });
  });
  await page.goto("/app/assinatura?stripe=success");
  await expect(page.getByText("Você voltou do Stripe. Consulte a situação do pagamento.")).toBeVisible();
  await expect(page.getByText("Plano ativo", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Verificar pagamento" }).click();
  await expect(page.getByText("Pagamento ainda não confirmado pelo Stripe.")).toBeVisible();
  await expect(page.getByText("Plano ativo", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Verificar pagamento" }).click();
  await expect(page.getByText("Pagamento confirmado pelo Stripe.")).toBeVisible();
  await expect(page.getByText("Plano ativo", { exact: true })).toBeVisible();
});
