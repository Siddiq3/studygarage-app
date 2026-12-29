import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// One tap to filter or choose, so nothing hides inside a dropdown.
export function Chip({ label, count, selected, onPress, role = "button" }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === "radio" ? { checked: selected } : { selected }}
      className={`min-h-[44px] flex-row items-center justify-center rounded-[12px] border px-4 active:opacity-70 ${
        selected ? "border-sg-board bg-sg-board" : "border-sg-border bg-sg-surface"
      }`}
    >
      <Text className={`text-[15px] leading-[22px] font-sg-semibold ${selected ? "text-[#F4EFE2]" : "text-sg-text"}`}>{label}</Text>
      {count == null ? null : (
        <Text className={`ml-1.5 text-[14px] leading-[22px] font-sg-bold ${selected ? "text-[#F2B632]" : "text-sg-muted"}`}>{count}</Text>
      )}
    </Pressable>
  );
}

// Runs to the screen edge, so the cut-off chip shows there is more to the side.
export function ChipRow({ options, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -16, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      className="mb-4"
    >
      {options.map((item) => (
        <Chip key={String(item.value)} label={item.label} count={item.count} selected={item.value === value} onPress={() => onChange(item.value)} />
      ))}
    </ScrollView>
  );
}

export function ChipGrid({ title, options, value, onChange }) {
  return (
    <View className="mb-6">
      <Text className="mb-2.5 text-[17px] leading-[24px] font-sg-display text-sg-text">{title}</Text>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap" style={{ gap: 8 }}>
        {options.map((item) => (
          <Chip key={String(item.value)} role="radio" label={item.label} selected={item.value === value} onPress={() => onChange(item.value)} />
        ))}
      </View>
    </View>
  );
}

// tabs: [{ value, label, icon, count }]
export function Tabs({ tabs, value, onChange }) {
  return (
    <View accessibilityRole="tablist" className="mt-4 flex-row rounded-[14px] bg-[#14342A]/30 p-1">
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            onPress={() => onChange(tab.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={`min-h-[48px] flex-1 flex-row items-center justify-center rounded-[11px] px-2 py-1.5 ${selected ? "bg-[#F6F1E7]" : "active:opacity-70"}`}
          >
            <Ionicons name={tab.icon} size={17} color={selected ? "#0F6E78" : "#F4EFE2"} />
            <Text className={`ml-2 shrink text-center text-[15px] leading-[20px] font-sg-bold ${selected ? "text-sg-text" : "text-[#F4EFE2]"}`}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionTitle({ title, hint, action, onAction }) {
  return (
    <View className="mb-2 min-h-[44px] flex-row items-center">
      <View className="flex-1 pr-2">
        <Text className="text-[20px] leading-[27px] font-sg-display text-sg-text">{title}</Text>
        {hint ? <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{hint}</Text> : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${action}: ${title}`} className="min-h-[44px] justify-center pl-3 active:opacity-60">
          <Text className="text-[15px] font-sg-bold text-[#0F6E78]">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Rows that belong together share one sheet, with a line between them.
export function Sheet({ children, className = "mb-6" }) {
  const rows = React.Children.toArray(children);
  return (
    <View className={`overflow-hidden rounded-[18px] bg-sg-surface ${className}`}>
      {rows.map((row, index) => (
        <View key={row.key ?? index}>
          {index ? <View className="ml-[72px] h-px bg-sg-border" /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

export function SheetRow({ icon, color = "#0F6E78", title, detail, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="min-h-[64px] flex-row items-center px-4 py-2.5 active:bg-sg-bg2">
      <View className="h-10 w-10 items-center justify-center">
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View className="ml-4 flex-1 pr-2">
        <Text className="text-[16px] leading-[23px] font-sg-bold text-sg-text">{title}</Text>
        {detail ? <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{detail}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#5F6A63" />
    </Pressable>
  );
}

// A calendar leaf: the date is what students look for.
export function DateLeaf({ date }) {
  const [, month, day] = date.split("-").map(Number);
  return (
    <View className="h-11 w-10 items-center overflow-hidden rounded-[9px] border border-sg-border bg-white">
      <View className="h-4 w-full items-center justify-center bg-[#C4481A]">
        <Text className="text-[11px] leading-[14px] font-sg-bold text-white">{MONTHS[month - 1]}</Text>
      </View>
      <Text className="text-[18px] leading-[25px] font-sg-display text-sg-text">{day}</Text>
    </View>
  );
}

const LETTER_COLORS = ["#0F6E78", "#8C2F4B", "#2B6A8F", "#17694F", "#6B4E9B", "#8F5E00"];
// The company's first letter in a colour that stays the same for that company.
export function CompanyLetter({ name }) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return (
    <View className="h-11 w-11 items-center justify-center rounded-[13px]" style={{ backgroundColor: LETTER_COLORS[sum % LETTER_COLORS.length] }}>
      <Text className="text-[20px] leading-[27px] font-sg-display text-[#F4EFE2]">{name[0].toUpperCase()}</Text>
    </View>
  );
}

// The student's target job as a hall ticket: the paper every one of these exams starts with.
// `behind` is the colour the ticket lies on, so the two punched holes look cut out.
export function HallTicket({ top, bottom, onPress, label, behind = "#14342A" }) {
  const Top = onPress ? Pressable : View;
  return (
    <View className="overflow-hidden rounded-[20px] bg-[#FFFCF5]">
      <Top onPress={onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={onPress ? label : undefined} className={`px-5 pb-4 pt-5 ${onPress ? "active:opacity-80" : ""}`}>
        {top}
      </Top>
      <View className="h-6 justify-center">
        <View className="mx-5 flex-row justify-between overflow-hidden">
          {Array.from({ length: 28 }, (_, index) => (
            <View key={index} className="h-[2px] w-1.5 rounded-full bg-[#14342A]/25" />
          ))}
        </View>
        <View className="absolute -left-3 h-6 w-6 rounded-full" style={{ backgroundColor: behind }} />
        <View className="absolute -right-3 h-6 w-6 rounded-full" style={{ backgroundColor: behind }} />
      </View>
      <View className="px-5 pb-5 pt-3">{bottom}</View>
    </View>
  );
}

export function MainButton({ label, onPress, disabled, icon = "arrow-forward" }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      className={`min-h-[52px] flex-row items-center justify-center rounded-[14px] px-4 py-2 active:opacity-85 ${disabled ? "bg-sg-bg2" : "bg-[#F2B632]"}`}
    >
      <Text className={`shrink text-center text-[16px] leading-[23px] font-sg-bold ${disabled ? "text-sg-muted" : "text-[#14342A]"}`}>{label}</Text>
      {icon && !disabled ? <Ionicons name={icon} size={18} color="#14342A" style={{ marginLeft: 8 }} /> : null}
    </Pressable>
  );
}
