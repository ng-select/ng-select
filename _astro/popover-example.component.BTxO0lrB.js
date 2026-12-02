import{Kt as e,Qt as t,Xt as n,Y as r,Zt as i,_t as a,at as o,bn as s,it as c,jt as l,pt as u,rt as d,vt as f}from"./common.MnBiGQnD.js";import{g as p,k as m,l as h,p as g,t as _}from"./public-api.D59qewQt.js";import{t as v}from"./data.service.CAQxFYTa.js";var y=class y{constructor(){this.dataService=s(v),this.people=m(this.dataService.getPeople())}static{this.ɵfac=function(e){return new(e||y)}}static{this.ɵcmp=o({type:y,selectors:[[`ng-popover-example`]],decls:36,vars:4,consts:[[1,`alert`,`alert-warning`],[`href`,`https://developer.mozilla.org/en-US/docs/Web/API/Popover_API`,`target`,`_blank`],[1,`clipped-box`],[`bindLabel`,`name`,`placeholder`,`Select a person`,3,`ngModelChange`,`items`,`ngModel`],[1,`alert`,`alert-info`],[`href`,`https://caniuse.com/mdn-api_htmlelement_showpopover`,`target`,`_blank`]],template:function(o,s){o&1&&(f(0,`div`,0)(1,`strong`)(2,`code`),e(3,`popover`),a(),e(4,` is deprecated and has no effect.`),a(),e(5,` The dropdown panel now always renders in an Angular CDK overlay, and the CDK uses the browser's native `),f(6,`a`,1),e(7,`Popover API top layer`),a(),e(8,` automatically wherever it is supported. Remove the input from your templates.
`),a(),f(9,`p`),e(10,` Because the panel renders in the top layer, it can never be clipped by `),f(11,`code`),e(12,`overflow: hidden`),a(),e(13,` containers and never ends up behind another element's stacking context — including native dialogs and Bootstrap modals:
`),a(),f(14,`h6`),e(15,`Inside a container with `),f(16,`code`),e(17,`overflow: hidden`),a()(),f(18,`div`,2)(19,`ng-select`,3),c(),i(`ngModelChange`,function(e){return n(s.selected1,e)||(s.selected1=e),e}),a()(),u(20,`br`),f(21,`h6`),e(22,`Another clipped container — same behavior, no inputs required`),a(),f(23,`div`,2)(24,`ng-select`,3),c(),i(`ngModelChange`,function(e){return n(s.selected2,e)||(s.selected2=e),e}),a()(),u(25,`br`),f(26,`div`,4),e(27,` In browsers without the `),f(28,`a`,5),e(29,`Popover API`),a(),e(30,`, the panel falls back to the CDK overlay container (`),f(31,`code`),e(32,`z-index: 1000`),a(),e(33,`). If something on your page still paints above it, raise the container in your global styles: `),f(34,`code`),e(35,`.cdk-overlay-container { z-index: 1056; }`),a()()),o&2&&(r(19),l(`items`,s.people()),t(`ngModel`,s.selected1),d(),r(5),l(`items`,s.people()),t(`ngModel`,s.selected2),d())},dependencies:[_,h,g,p],styles:[`.clipped-box[_ngcontent-%COMP%] {
  padding: 10px;
  height: 80px;
  border: 1px solid #999;
  overflow: hidden;
}

.alert-info[_ngcontent-%COMP%] {
  background-color: #d1ecf1;
  border-color: #bee5eb;
  color: #0c5460;
  padding: 0.75rem 1.25rem;
  border-radius: 4px;
}
.alert-info[_ngcontent-%COMP%]   ul[_ngcontent-%COMP%] {
  padding-left: 1.2rem;
}
.alert-info[_ngcontent-%COMP%]   a[_ngcontent-%COMP%] {
  color: #0c5460;
}`],changeDetection:1})}};export{y as PopoverExampleComponent};