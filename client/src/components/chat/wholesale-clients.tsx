import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { User, WholesaleClientWithUser, InsertWholesaleClient } from "@shared/schema";
import { 
  Building2, 
  Plus, 
  Search, 
  Filter, 
  Globe, 
  Mail, 
  Phone, 
  MapPin,
  Calendar,
  Edit,
  Trash2,
  Star,
  Building,
  Store,
  Factory
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface WholesaleClientsProps {
  currentUser: User | null;
}

// Helper function to get business type icon
function getBusinessTypeIcon(businessType: string) {
  switch (businessType) {
    case "retail":
      return <Store className="h-4 w-4" />;
    case "manufacturing":
      return <Factory className="h-4 w-4" />;
    case "distribution":
      return <Building className="h-4 w-4" />;
    default:
      return <Building2 className="h-4 w-4" />;
  }
}

// Helper function to get status color
function getStatusColor(status: string) {
  switch (status) {
    case "hot":
      return "bg-red-500/20 text-red-300 border-red-500/30";
    case "warm":
      return "bg-orange-500/20 text-orange-300 border-orange-500/30";
    case "cold":
      return "bg-blue-500/20 text-blue-300 border-blue-500/30";
    case "contacted":
      return "bg-green-500/20 text-green-300 border-green-500/30";
    case "proposal_sent":
      return "bg-purple-500/20 text-purple-300 border-purple-500/30";
    case "closed":
      return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    default:
      return "bg-cyan-500/20 text-cyan-300 border-cyan-500/30";
  }
}

export default function WholesaleClients({ currentUser }: WholesaleClientsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // State for filters and search
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [businessTypeFilter, setBusinessTypeFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // Fetch clients
  const { data: clients = [], isLoading } = useQuery<WholesaleClientWithUser[]>({
    queryKey: ["/api/clients", { 
      search: searchTerm || undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      region: regionFilter !== "all" ? regionFilter : undefined,
      businessType: businessTypeFilter !== "all" ? businessTypeFilter : undefined,
      limit: 100
    }],
  });

  // Create client mutation
  const createClientMutation = useMutation({
    mutationFn: async (clientData: InsertWholesaleClient) => {
      const response = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientData),
      });
      if (!response.ok) throw new Error("Failed to create client");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Клиент добавлен", description: "Новый клиент успешно добавлен в базу" });
      setIsCreateDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось добавить клиента", variant: "destructive" });
    },
  });

  // Filter clients based on search and filters
  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const matchesSearch = searchTerm === "" || 
        client.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.website?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === "all" || client.status === statusFilter;
      const matchesRegion = regionFilter === "all" || client.region === regionFilter;
      const matchesBusinessType = businessTypeFilter === "all" || client.businessType === businessTypeFilter;
      
      return matchesSearch && matchesStatus && matchesRegion && matchesBusinessType;
    });
  }, [clients, searchTerm, statusFilter, regionFilter, businessTypeFilter]);

  // Group clients by status for stats
  const clientStats = useMemo(() => {
    const stats = clients.reduce((acc, client) => {
      acc[client.status] = (acc[client.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return stats;
  }, [clients]);

  const handleCreateClient = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const clientData: InsertWholesaleClient = {
      companyName: formData.get("companyName") as string,
      businessType: formData.get("businessType") as "brand" | "production" | "retail" | "distribution" | "other",
      website: formData.get("website") as string || null,
      contactEmail: formData.get("contactEmail") as string || null,
      contactPhone: formData.get("contactPhone") as string || null,
      region: formData.get("region") as string,
      companySize: (formData.get("companySize") as string) || null,
      status: formData.get("status") as "potential" | "active" | "partner" | "cold",
      foundBy: "manual",
      notes: formData.get("notes") as string || null,
      addedBy: currentUser?.id || null,
    };
    
    createClientMutation.mutate(clientData);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header with search and filters */}
      <div className="p-4 border-b border-orange-500/30">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Building2 className="h-5 w-5 text-orange-400" />
            <h3 className="font-medium text-orange-300">База клиентов</h3>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                size="sm" 
                className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border-orange-500/30"
                data-testid="button-add-client"
              >
                <Plus className="h-4 w-4 mr-1" />
                Добавить
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md bg-black/95 border-orange-500/30">
              <DialogHeader>
                <DialogTitle className="text-orange-300">Добавить клиента</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateClient} className="space-y-4">
                <div>
                  <Label htmlFor="companyName" className="text-orange-300">Название компании *</Label>
                  <Input 
                    id="companyName" 
                    name="companyName" 
                    required 
                    className="bg-black/50 border-orange-500/30 text-orange-100"
                    data-testid="input-company-name"
                  />
                </div>
                
                <div>
                  <Label htmlFor="businessType" className="text-orange-300">Тип бизнеса *</Label>
                  <Select name="businessType" required>
                    <SelectTrigger className="bg-black/50 border-orange-500/30 text-orange-100">
                      <SelectValue placeholder="Выберите тип" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="retail">Розничная торговля</SelectItem>
                      <SelectItem value="production">Производство</SelectItem>
                      <SelectItem value="distribution">Дистрибуция</SelectItem>
                      <SelectItem value="brand">Бренд</SelectItem>
                      <SelectItem value="other">Другое</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="region" className="text-orange-300">Регион *</Label>
                  <Select name="region" required>
                    <SelectTrigger className="bg-black/50 border-orange-500/30 text-orange-100">
                      <SelectValue placeholder="Выберите регион" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="moscow">Москва</SelectItem>
                      <SelectItem value="spb">Санкт-Петербург</SelectItem>
                      <SelectItem value="ekb">Екатеринбург</SelectItem>
                      <SelectItem value="nsk">Новосибирск</SelectItem>
                      <SelectItem value="kzn">Казань</SelectItem>
                      <SelectItem value="other">Другой</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="status" className="text-orange-300">Статус *</Label>
                  <Select name="status" required>
                    <SelectTrigger className="bg-black/50 border-orange-500/30 text-orange-100">
                      <SelectValue placeholder="Выберите статус" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="potential">Потенциальный</SelectItem>
                      <SelectItem value="active">Активный</SelectItem>
                      <SelectItem value="partner">Партнер</SelectItem>
                      <SelectItem value="cold">Холодный</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="website" className="text-orange-300">Сайт</Label>
                  <Input 
                    id="website" 
                    name="website" 
                    type="url" 
                    placeholder="https://..."
                    className="bg-black/50 border-orange-500/30 text-orange-100"
                    data-testid="input-website"
                  />
                </div>
                
                <div>
                  <Label htmlFor="contactEmail" className="text-orange-300">Email</Label>
                  <Input 
                    id="contactEmail" 
                    name="contactEmail" 
                    type="email" 
                    className="bg-black/50 border-orange-500/30 text-orange-100"
                    data-testid="input-contact-email"
                  />
                </div>
                
                <div>
                  <Label htmlFor="notes" className="text-orange-300">Заметки</Label>
                  <Textarea 
                    id="notes" 
                    name="notes" 
                    className="bg-black/50 border-orange-500/30 text-orange-100"
                    rows={3}
                    data-testid="textarea-notes"
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                  disabled={createClientMutation.isPending}
                  data-testid="button-submit-client"
                >
                  {createClientMutation.isPending ? "Добавление..." : "Добавить клиента"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-orange-400" />
          <Input
            placeholder="Поиск по названию, email, сайту..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-black/50 border-orange-500/30 text-orange-100 placeholder-orange-400/50"
            data-testid="input-search-clients"
          />
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="text-center">
            <div className="text-orange-300 font-medium">{clientStats.hot || 0}</div>
            <div className="text-orange-400/70">Горячих</div>
          </div>
          <div className="text-center">
            <div className="text-orange-300 font-medium">{clientStats.warm || 0}</div>
            <div className="text-orange-400/70">Теплых</div>
          </div>
          <div className="text-center">
            <div className="text-orange-300 font-medium">{clients.length}</div>
            <div className="text-orange-400/70">Всего</div>
          </div>
        </div>
      </div>

      {/* Client List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-orange-400">
            Загрузка клиентов...
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="p-4 text-center">
            <Building2 className="h-12 w-12 text-orange-400/50 mx-auto mb-2" />
            <p className="text-orange-400/70 text-sm">
              {searchTerm ? "Клиенты не найдены" : "База клиентов пуста"}
            </p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {filteredClients.map((client) => (
              <Card 
                key={client.id} 
                className="bg-black/30 border-orange-500/20 hover:border-orange-500/40 transition-colors"
                data-testid={`card-client-${client.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      {getBusinessTypeIcon(client.businessType)}
                      <CardTitle className="text-sm text-orange-300">
                        {client.companyName}
                      </CardTitle>
                    </div>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${getStatusColor(client.status)}`}
                    >
                      {client.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  <div className="text-xs text-orange-400/70 space-y-1">
                    {client.contactEmail && (
                      <div className="flex items-center space-x-2">
                        <Mail className="h-3 w-3" />
                        <span>{client.contactEmail}</span>
                      </div>
                    )}
                    {client.website && (
                      <div className="flex items-center space-x-2">
                        <Globe className="h-3 w-3" />
                        <span className="truncate">{client.website}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-3 w-3" />
                      <span>{client.region} • {client.businessType}</span>
                    </div>
                    {client.createdAt && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-3 w-3" />
                        <span>Добавлен {format(new Date(client.createdAt), "dd.MM.yyyy")}</span>
                      </div>
                    )}
                  </div>
                  
                  {client.aiTags && client.aiTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {client.aiTags.slice(0, 3).map((tag) => (
                        <Badge 
                          key={tag} 
                          variant="secondary" 
                          className="text-xs bg-orange-500/10 text-orange-400 border-orange-500/20"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {client.aiTags.length > 3 && (
                        <Badge 
                          variant="secondary" 
                          className="text-xs bg-orange-500/10 text-orange-400 border-orange-500/20"
                        >
                          +{client.aiTags.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}