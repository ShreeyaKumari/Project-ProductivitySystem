
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { ImportantDate, Task } from '@/types';
import { getImportantDatesFromLocalStorage, saveImportantDatesToLocalStorage } from '@/lib/important-date-storage';
import { getTasksFromLocalStorage } from '@/lib/task-storage';
import { format, parseISO, isValid, startOfDay } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CalendarDays, Star, PlusCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export function CalendarView() {
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date | undefined>(new Date());
  const [importantDates, setImportantDates] = useState<ImportantDate[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [isImportantDateModalOpen, setIsImportantDateModalOpen] = useState(false);
  const [newImportantDateDesc, setNewImportantDateDesc] = useState('');
  const [newImportantDateDate, setNewImportantDateDate] = useState<Date | undefined>(new Date());

  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
    setImportantDates(getImportantDatesFromLocalStorage());
    const refreshTasks = () => setTasks(getTasksFromLocalStorage());
    refreshTasks();
    window.addEventListener('deyweaver-tasks-updated', refreshTasks);
    return () => window.removeEventListener('deyweaver-tasks-updated', refreshTasks);
  }, []);

  const tasksForSelectedDay = useMemo(() => {
    if (!currentCalendarDate) return [];
    const dayStr = format(currentCalendarDate, 'yyyy-MM-dd');
    return tasks
      .filter((t) => t.dueDate && isValid(parseISO(t.dueDate)) && format(parseISO(t.dueDate), 'yyyy-MM-dd') === dayStr)
      .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99'));
  }, [currentCalendarDate, tasks]);

  const importantDatesByDay = useMemo(() => {
    const map = new Map<string, ImportantDate[]>();
    importantDates.forEach(impDate => {
      if (impDate.date && isValid(parseISO(impDate.date))) {
        const dayStr = format(parseISO(impDate.date), 'yyyy-MM-dd');
        if (!map.has(dayStr)) {
          map.set(dayStr, []);
        }
        map.get(dayStr)?.push(impDate);
      }
    });
    return map;
  }, [importantDates]);

  const selectedDayItems: ImportantDate[] = useMemo(() => {
    if (!currentCalendarDate) return [];
    const dayStr = format(currentCalendarDate, 'yyyy-MM-dd');
    return importantDatesByDay.get(dayStr) || [];
  }, [currentCalendarDate, importantDatesByDay]);

  const calendarModifiers = useMemo(() => {
    const modifiers: Record<string, Date[]> = {
      important: [],
    };
    importantDates.forEach(impDate => {
       if (impDate.date && isValid(parseISO(impDate.date))) {
        modifiers.important.push(startOfDay(parseISO(impDate.date)));
       }
    });
    return modifiers;
  }, [importantDates]);

  const calendarModifierStyles = {
    important: { borderColor: 'hsl(var(--accent))', borderWidth: '2px', borderRadius: 'var(--radius)' }
  };

  const handleAddImportantDate = () => {
    if (!newImportantDateDesc.trim() || !newImportantDateDate) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please provide a description and select a date for the important event.',
      });
      return;
    }
    const newDate: ImportantDate = {
      id: `imp-${Date.now()}`,
      date: newImportantDateDate.toISOString(),
      description: newImportantDateDesc.trim(),
      type: 'importantDate',
    };
    const updatedImportantDates = [...importantDates, newDate];
    setImportantDates(updatedImportantDates);
    saveImportantDatesToLocalStorage(updatedImportantDates);
    toast({
      title: 'Important Date Added',
      description: `"${newDate.description}" on ${format(newImportantDateDate, 'PPP')} added.`,
    });
    setIsImportantDateModalOpen(false);
    setNewImportantDateDesc('');
    setNewImportantDateDate(new Date());
  };
  
  if (!isMounted) {
    return <div className="text-center p-8">Loading calendar...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="md:col-span-2 shadow-lg">
        <CardHeader className="flex flex-row justify-between items-center">
          <CardTitle>Important Dates Calendar</CardTitle>
           <Dialog open={isImportantDateModalOpen} onOpenChange={setIsImportantDateModalOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <PlusCircle className="h-4 w-4 mr-2" />
                Add Important Date
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Important Date</DialogTitle>
                <DialogDescription>
                  Specify the date and description for your important event.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="impDateDesc" className="text-right">Description</Label>
                  <Input 
                    id="impDateDesc" 
                    value={newImportantDateDesc} 
                    onChange={(e) => setNewImportantDateDesc(e.target.value)} 
                    className="col-span-3" 
                    placeholder="e.g., Mom's Birthday"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="impDateDate" className="text-right">Date</Label>
                  <div className="col-span-3">
                    <Calendar
                        mode="single"
                        selected={newImportantDateDate}
                        onSelect={setNewImportantDateDate}
                        initialFocus
                        className="rounded-md border p-0 [&_button]:h-8 [&_button]:w-8 [&_caption_label]:text-sm [&_caption_label]:font-medium"
                      />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsImportantDateModalOpen(false)}>Cancel</Button>
                <Button onClick={handleAddImportantDate}>Add Date</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="p-2 sm:p-4">
          <Calendar
            mode="single"
            selected={currentCalendarDate}
            onSelect={setCurrentCalendarDate}
            className="rounded-md border w-full"
            modifiers={calendarModifiers}
            modifiersStyles={calendarModifierStyles}
            footer={
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs p-2 border-t">
                <div className="flex items-center"><span className="h-3 w-3 rounded-md border-2 mr-1.5" style={{borderColor: calendarModifierStyles.important.borderColor}}></span> Important Date</div>
              </div>
            }
          />
        </CardContent>
      </Card>

      <Card className="shadow-lg h-fit">
        <CardHeader>
          <CardTitle className="flex items-center">
            <CalendarDays className="h-6 w-6 mr-2 text-primary" />
            Events for {currentCalendarDate ? format(currentCalendarDate, 'PPP') : 'Selected Day'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-20rem)] max-h-[450px] pr-3">
            <div className="space-y-4">
              {tasksForSelectedDay.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Scheduled Tasks</p>
                  <ul className="space-y-2">
                    {tasksForSelectedDay.map((task) => (
                      <li key={task.id} className="p-3 bg-muted/50 rounded-md shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-medium text-sm ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                            {task.name}
                          </span>
                          {task.startTime && task.endTime && (
                            <span className="flex items-center text-xs text-muted-foreground whitespace-nowrap">
                              <Clock className="h-3 w-3 mr-1" />
                              {task.startTime}–{task.endTime}
                            </span>
                          )}
                        </div>
                        {task.category && (
                          <p className="text-xs text-muted-foreground mt-1">{task.category}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedDayItems.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Important Dates</p>
                  <ul className="space-y-2">
                    {selectedDayItems.map(item => (
                      <li key={item.id} className="p-3 bg-muted/50 rounded-md shadow-sm">
                        <div className="flex items-center">
                          <Star className="h-4 w-4 mr-2 text-accent" />
                          <span className="font-medium text-sm text-accent-foreground">{item.description}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {tasksForSelectedDay.length === 0 && selectedDayItems.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {currentCalendarDate ? "Nothing scheduled for this day." : "Select a day to see what's on."}
                </p>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
