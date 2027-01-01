import { Component, input } from '@angular/core';
import { APP } from '../app.meta';

/** Logo + nom de l'application (public/logo.svg, title de package.json) */
@Component({
  selector: 'app-brand',
  template: `
    <img class="mark" src="logo.svg" alt="" [style.width.px]="size()" [style.height.px]="size()" />
    <span class="txt">
      <span class="name">{{ app.name }}</span>
      @if (version()) {
        <span class="ver">{{ app.version }}</span>
      }
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: inherit;
    }
    .mark {
      flex: none;
      border-radius: 25%;
    }
    .txt {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }
    .name {
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.02em;
      white-space: nowrap;
    }
    .ver {
      font-family: var(--poad-font-mono);
      font-size: 10px;
      color: var(--poad-fg-muted);
    }
  `,
})
export class BrandComponent {
  protected readonly app = APP;
  readonly size = input(32);
  readonly version = input(false);
}
