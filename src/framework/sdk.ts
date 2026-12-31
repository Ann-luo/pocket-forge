import type {ModuleManifest} from '../types';
import type {FeatureDef,SettingDef} from '../features';

/** Build-time API. Only trusted local modules may provide implementation code. */
export interface Extension {
  id:string; name:string; iconName:string; version:string; description:string; help:string;
  requires?:string[]; optional?:string[]; scope:'device'|'topic'; dataVersion:number;
  features?:Omit<FeatureDef,'moduleId'|'available'|'source'>[];
  settings?:Omit<SettingDef,'moduleId'|'group'>[];
  cost?:ModuleManifest['cost'];
}
export type Message={role:'system'|'user'|'assistant',content:string};
export interface AppContext<T> {
  root:HTMLElement;
  signal:AbortSignal;
  read():T|undefined;
  write(value:T):void;
  topic:string;
  setting(id:string):string|boolean|number|undefined;
  enabled(feature:string):boolean;
  installed(module:string):boolean;
  open(module:string):void;
  toast(message:string):void;
  ai:{ready():boolean; ask(messages:Message[],maxTokens?:number):Promise<string>};
  emit(event:string, value?:unknown):void;
  on(event:string, callback:(value:unknown)=>void):void;
}
export interface App<T> {
  mount(ctx:AppContext<T>):void|(()=>void);
  migrate?(data:unknown,from:number):T;
  validate(data:unknown):boolean;
}
