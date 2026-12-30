declare const VERSION: string;

interface Window {
  __WAOTYUTIL_LOADER_VERSION__?: string;
}

interface BaseField {
  name: string;
  description: string;
  url?: string;
}

interface InputField extends BaseField {
  type: "input";
  dataType: "text" | "secret" | "resolution" | "number";
  value: string | number | null;
  min?: number;
  max?: number;
  step?: number;
}

interface SliderField extends BaseField {
  type: "slider";
  dataType: "percent" | "megabytes" | "number";
  value: number;
  min: number;
  max: number;
  step: number;
}

interface ToggleField extends BaseField {
  type: "toggle";
  value: boolean;
}

type ConfigField = InputField | SliderField | ToggleField;

interface ConfigOption {
  name: string;
  description: string;
  fields: Record<string, ConfigField>;
}

interface Module {
  name: string;
  description: string;
  open?: boolean;
  options: Record<string, ConfigOption>;
}

interface ConfigModel {
  storageKey: string;
  modules: Record<string, Module>;
}

type SettingFieldType = "text" | "number" | "slider" | "boolean";

interface SettingField {
  name: string;
  description: string;
  type: SettingFieldType;
  value: any;
  min?: number;
  max?: number;
  step?: number;
  datatype?: string;
  fields?: Record<string, SettingField>;
}

interface OptionConfig {
  name: string;
  description: string;
  fields?: Record<string, SettingField>;
}
