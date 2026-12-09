<script setup lang="ts">
import { ref, computed, inject, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Slot, useSecretSauce } from '@secretsauce/ui'
import DayCard from '../components/DayCard.vue'
import AddEntryDialog from '../components/AddEntryDialog.vue'
import { buildDays, localToday, shiftDate, type DateWindow, type ResolvedSlot, type TimelineEntry } from '../days'
import { defaultTimelineSettings, fetchTimelineSettings, normalizeTimelineSettings, windowForSettings, type TimelineSettings } from '../settings'
const ss=useSecretSauce()
const today=ref(localToday()),settings=ref<TimelineSettings>(defaultTimelineSettings()),windowDates=ref<DateWindow>(windowForSettings(today.value,settings.value)),manuallyExpanded=ref(false)
const entries=ref<TimelineEntry[]>([]),slots=ref<Record<string,ResolvedSlot[]>>({}),error=ref(''),expanded=ref(new Set<string>()),active=ref<{date:string;mealType:string}|null>(null)
const phone=ref(window.innerWidth<1024),widgetsOpen=ref<string[]>([])
const registry=inject<any>('__SS_SLOT_REGISTRY__')
const widgets=computed(()=>registry?.getContributions('timeline.sidebar')||[])
const days=computed(()=>buildDays(windowDates.value,slots.value,entries.value,today.value))
const past=computed(()=>days.value.filter(day=>day.isPast)),future=computed(()=>days.value.filter(day=>!day.isPast))
let revision=0,timer:ReturnType<typeof setTimeout>|undefined,disposed=false
async function load(){clearTimeout(timer);const n=++revision;const {from,to}=windowDates.value;error.value=''
  try{
    const timeline:TimelineEntry[]=[],resolved:Record<string,ResolvedSlot[]>={}
    // Bound both APIs: timeline allows a 62-day difference (63 inclusive), slots 92 inclusive.
    for(let start=from;start<=to;){
      const end=shiftDate(start,62)<to?shiftDate(start,62):to
      const query={from:start,to:end}
      const [meals,daySlots]=await Promise.all([ss.api.get<TimelineEntry[]>('/api/timeline',query),ss.api.get<{days:Record<string,ResolvedSlot[]>}>('/api/x/core-timeline/slots',query)])
      if(n!==revision||disposed)return
      timeline.push(...meals);Object.assign(resolved,daySlots.days)
      start=shiftDate(end,1)
    }
    entries.value=timeline;slots.value=resolved
  }catch(failure:any){if(n===revision&&!disposed)error.value=failure.message||'Could not load Timeline'}
}
function refresh(){clearTimeout(timer);timer=setTimeout(load,300)}
const stops=[
  ...['timeline:created','timeline:updated','timeline:deleted','core-timeline:slots-changed','recipe:deleted'].map(name=>ss.on(name,refresh)),
  ss.on('core-timeline:settings-changed',(msg:any)=>{
    const next=normalizeTimelineSettings(msg?.data??msg)
    settings.value=next
    if(!manuallyExpanded.value&&!disposed){
      today.value=localToday()
      windowDates.value=windowForSettings(today.value,next)
      load()
    }
  }),
]
function resize(){phone.value=window.innerWidth<1024}
function earlier(){manuallyExpanded.value=true;windowDates.value={...windowDates.value,from:shiftDate(windowDates.value.from,-4)};load()}
function more(){manuallyExpanded.value=true;windowDates.value={...windowDates.value,to:shiftDate(windowDates.value.to,5)};load()}
async function reset(){
  manuallyExpanded.value=false
  today.value=localToday()
  settings.value=await fetchTimelineSettings(ss)
  if(disposed)return
  windowDates.value=windowForSettings(today.value,settings.value)
  expanded.value.clear()
  await load()
  await nextTick()
  document.querySelector('.day-card.is-today')?.scrollIntoView?.({block:'start',behavior:'smooth'})
}
function toggle(date:string){if(expanded.value.has(date))expanded.value.delete(date);else expanded.value.add(date)}
function pastLabel(date:string){return new Date(`${date}T12:00:00`).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}
function summary(day:any){return day.slots.flatMap((slot:any)=>slot.entries.map((entry:any)=>`${entry.status==='cooked'?'✓ ':''}${slot.label.toUpperCase()} ${entry.recipe?.title||entry.title||'Planned meal'}`)).join(' · ')||'—'}
async function init(){
  settings.value=await fetchTimelineSettings(ss)
  if(disposed)return
  today.value=localToday()
  windowDates.value=windowForSettings(today.value,settings.value)
  await load()
}
onMounted(()=>{init();window.addEventListener('resize',resize)})
onBeforeUnmount(()=>{disposed=true;++revision;clearTimeout(timer);stops.forEach(stop=>{if(typeof stop==='function')stop()});window.removeEventListener('resize',resize)})
</script>
<template>
  <div class="timeline-page">
    <div class="timeline-toolbar"><h2>Timeline</h2><Button label="Today" icon="pi pi-calendar" size="small" outlined @click="reset" /></div><Message v-if="error" severity="error">{{error}}</Message>
    <div class="timeline-container">
      <aside class="timeline-sidebar-wrapper">
        <Accordion v-if="phone" v-model:value="widgetsOpen" multiple><AccordionPanel v-for="widget in widgets" :key="widget.id" :value="widget.id"><AccordionHeader>{{widget.pluginId==='core-shortlist'?'Shortlist':widget.pluginId==='core-meal-planner-ai'?'AI meal suggestions':widget.pluginId==='core-recurring'?'Recurring meals':widget.pluginId}}</AccordionHeader><AccordionContent><component :is="widget.component" :context="windowDates" /></AccordionContent></AccordionPanel></Accordion>
        <Slot v-else name="timeline.sidebar" :context="windowDates" />
      </aside>
      <div class="timeline-feed"><Button label="Show 4 earlier days" size="small" text @click="earlier" />
        <div v-if="past.length" class="past-days"><div v-for="day in past" :key="day.date" :data-timeline-date="expanded.has(day.date)?undefined:day.date"><Button class="past-day-line" :label="`${pastLabel(day.date)} · ${summary(day)}`" size="small" text :aria-expanded="expanded.has(day.date)" @click="toggle(day.date)" /><DayCard v-if="expanded.has(day.date)" :day="day" @add="active=$event" @changed="load" /></div></div>
        <DayCard v-for="day in future" :key="day.date" :day="day" @add="active=$event" @changed="load" />
        <Button label="Show 5 more days" size="small" outlined @click="more" />
      </div>
    </div>
    <AddEntryDialog :visible="!!active" :date="active?.date||today" :mealType="active?.mealType||''" @update:visible="value=>{if(!value)active=null}" @created="load" />
  </div>
</template>
<style scoped>
.timeline-page{padding:.625rem .75rem;max-width:75rem;width:100%;min-width:0;margin:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}
.timeline-toolbar{display:flex;align-items:center;justify-content:space-between;gap:.5rem;min-width:0}
.timeline-toolbar h2{margin:0;font-size:1.15rem;line-height:1.2;min-width:0}
.timeline-toolbar :deep(.p-button){padding:.25rem .5rem;font-size:.8125rem;flex-shrink:0}
.timeline-container{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:.625rem;align-items:start;min-width:0}
.timeline-sidebar-wrapper{grid-column:2;grid-row:1;display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem;min-width:0}
.timeline-sidebar-wrapper :deep(.p-accordion){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10.5rem),1fr));gap:.375rem;min-width:0}
.timeline-sidebar-wrapper :deep(.p-accordionpanel){border:1px solid var(--p-content-border-color);border-radius:var(--p-content-border-radius);overflow:hidden;min-width:0}
.timeline-sidebar-wrapper :deep(.p-accordionpanel:has([aria-expanded="true"])){grid-column:1/-1}
.timeline-sidebar-wrapper :deep(.p-accordionheader){padding:.3rem .5rem;font-size:.78rem;min-width:0;gap:.25rem}
.timeline-sidebar-wrapper :deep(.p-accordioncontent-content){padding:.375rem .5rem;min-width:0}
.timeline-feed{grid-column:1;grid-row:1;display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem;min-width:0}
.timeline-feed > :deep(.p-button){padding:.2rem .5rem;font-size:.8rem}
.past-days{padding:.2rem .375rem;border:1px solid var(--p-content-border-color);border-radius:var(--p-content-border-radius);background:var(--p-surface-50);display:grid;grid-template-columns:minmax(0,1fr);gap:.125rem;min-width:0}
.past-days > div{min-width:0}
.past-day-line{width:100%;max-width:100%;min-width:0;justify-content:flex-start;text-align:left;padding:.15rem .375rem;font-size:.78rem;line-height:1.2;min-height:0}
.past-day-line :deep(.p-button-label){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.past-days .day-card{margin:.25rem 0}
@media(max-width:1023px){.timeline-container{grid-template-columns:minmax(0,1fr);gap:.375rem}.timeline-sidebar-wrapper{grid-column:1;grid-row:1}.timeline-feed{grid-column:1;grid-row:2}}
@media(max-width:767px){.timeline-page{padding:.375rem .5rem;gap:.375rem}.timeline-feed{gap:.375rem}}
</style>
