import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import './components.css';

type ButtonProps = ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'danger'; busy?: boolean };
export function Button({variant='primary',busy=false,disabled,className='',type='button',children,...props}:ButtonProps) {
  return <button {...props} type={type} className={`ds-button ds-button--${variant} ${className}`} disabled={disabled||busy} aria-busy={busy||undefined}>{busy ? 'Aguarde…' : children}</button>;
}
export function Field({label,children}: {label:string;children:ReactNode}) {return <label className="ds-field"><span>{label}</span>{children}</label>;}
export function TextInput({className='',...props}:ComponentProps<'input'>){return <input {...props} className={`ds-input ${className}`} />;}
export function Select({className='',...props}:ComponentProps<'select'>){return <select {...props} className={`ds-input ${className}`} />;}
export function Status({tone='neutral',children}:{tone?:'neutral'|'success'|'warning'|'danger';children:ReactNode}) {return <span className={`ds-status ds-status--${tone}`}>{children}</span>;}
export function PageHeading({title,subtitle,children}:{title:string;subtitle:string;children?:ReactNode}){return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{children}</div>;}
export function Table({className='',...props}:ComponentProps<'table'>){return <div className="ds-table-scroll"><table {...props} className={`ds-table ${className}`}/></div>;}
export function EmptyState({children}:{children:ReactNode}){return <div className="ds-empty">{children}</div>;}
export function ConfirmAction({trigger='Excluir',title,description,onConfirm}:{trigger?:string;title:string;description:string;onConfirm:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null); const id=useId();
 return <><Button variant="danger" onClick={()=>{if(dialog.current){dialog.current.returnValue='';dialog.current.showModal();}}}>{trigger}</Button><dialog className="ds-dialog" ref={dialog} aria-labelledby={id} onClose={()=>{if(dialog.current?.returnValue==='confirm')onConfirm();}}><h2 id={id}>{title}</h2><p>{description}</p><form method="dialog" className="ds-row"><Button variant="secondary" type="submit" value="cancel" autoFocus>Cancelar</Button><Button variant="danger" type="submit" value="confirm">Confirmar</Button></form></dialog></>;
}
export function Tabs({items}:{items:readonly {label:string;content:ReactNode}[]}){
 const [active,setActive]=useState(0);const id=useId();const refs=useRef<(HTMLButtonElement|null)[]>([]);
 return <><div role="tablist" aria-label="Exemplos de conteúdo" className="ds-row">{items.map((item,i)=><button key={item.label} className="ds-tab" type="button" role="tab" ref={node=>{refs.current[i]=node;}} id={`${id}-tab-${i}`} aria-selected={active===i} aria-controls={`${id}-panel-${i}`} tabIndex={active===i?0:-1} onClick={()=>setActive(i)} onKeyDown={e=>{let next=i;if(e.key==='ArrowRight')next=(i+1)%items.length;else if(e.key==='ArrowLeft')next=(i+items.length-1)%items.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=items.length-1;else return;e.preventDefault();setActive(next);refs.current[next]?.focus();}}>{item.label}</button>)}</div>{items.map((item,i)=><div key={item.label} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} hidden={active!==i} tabIndex={0}>{item.content}</div>)}</>;
}
