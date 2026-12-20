import { useModels } from '../Models';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Globe, Users, FileText, PenTool, BarChart2,
  ArrowRight, Sparkles, TrendingUp, Zap, Shield, MessageSquare, Image as ImageIcon,
  Package, FileSearch,
} from 'lucide-react';

const getTools = (model) => [
  {
    title: 'Keyword Research',
    description: 'Khám phá từ khóa tiềm năng, phân tích volume, độ khó và search intent',
    icon: Search,
    path: '/keywords',
    color: 'from-blue-500 to-indigo-600',
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-600',
    features: ['Search Volume', 'Keyword Difficulty', 'Search Intent', 'Topic Clusters'],
  },
  {
    title: 'Technical SEO Audit',
    description: 'Kiểm tra toàn diện SEO kỹ thuật: meta tags, headings, schema, performance',
    icon: Globe,
    path: '/audit',
    color: 'from-emerald-500 to-teal-600',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    features: ['Meta Tags', 'Page Speed', 'Schema Markup', 'Core Web Vitals'],
  },
  {
    title: 'Phân tích đối thủ',
    description: 'Phân tích chiến lược SEO của đối thủ như SEMrush, tìm keyword gaps',
    icon: Users,
    path: '/competitors',
    color: 'from-orange-500 to-red-600',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-600',
    features: ['Domain Authority', 'Keyword Gaps', 'Backlink Analysis', 'Content Strategy'],
  },
  {
    title: 'Content Optimization',
    description: 'Tối ưu nội dung theo chuẩn SEO, kiểm tra readability và E-E-A-T',
    icon: FileText,
    path: '/content',
    color: 'from-purple-500 to-pink-600',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-600',
    features: ['Keyword Density', 'Readability', 'E-E-A-T Score', 'LSI Keywords'],
  },
  {
    title: 'AI Content Writer',
    description: `Viết blog hoặc bài sản phẩm SEO với ${model}, kèm meta, schema và ảnh AI`,
    icon: PenTool,
    path: '/blog',
    color: 'from-pink-500 to-rose-600',
    bgColor: 'bg-pink-50',
    textColor: 'text-pink-600',
    features: ['Blog SEO', 'Bài sản phẩm', 'FAQ Schema', 'Ảnh AI'],
  },
  {
    title: 'Tab sản phẩm',
    description: 'Quản lý tab hướng dẫn sử dụng và bảo quản cho sản phẩm WooCommerce',
    icon: Package,
    path: '/product-tabs',
    color: 'from-cyan-500 to-blue-600',
    bgColor: 'bg-cyan-50',
    textColor: 'text-cyan-600',
    features: ['WooCommerce', 'Google Sheet', 'Usage Tab', 'Storage Tab'],
  },
  {
    title: 'Tìm & thay thế WP',
    description: 'Tìm bài, xem trước và thay nội dung hàng loạt trên WordPress và WooCommerce',
    icon: FileSearch,
    path: '/wp-post-finder',
    color: 'from-rose-500 to-red-600',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-600',
    features: ['WordPress', 'WooCommerce', 'Xem trước', 'Hoàn tác'],
  },
  {
    title: 'Chat GPT',
    description: `Trò chuyện trực tiếp với ${model} để brainstorm, phân tích SEO, viết nội dung và hỗ trợ code`,
    icon: MessageSquare,
    path: '/chat',
    color: 'from-indigo-500 to-violet-600',
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-600',
    features: ['Streaming Chat', 'SEO Mode', 'Code Mode', 'Prompt Ideas'],
  },
  {
    title: 'Tạo ảnh SEO',
    description: 'Tạo ảnh blog, hero và social preview tối ưu cho nội dung SEO bằng AI image model',
    icon: ImageIcon,
    path: '/images',
    color: 'from-teal-500 to-cyan-600',
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-600',
    features: ['Blog Hero', 'Alt Text', 'Prompt SEO', 'PNG Output'],
  },
  {
    title: 'Organic Sales',
    description: 'Map intent, tối ưu money page, internal link, SERP gap, rank opportunity và schema để tăng lead organic',
    icon: TrendingUp,
    path: '/sales',
    color: 'from-emerald-500 to-lime-600',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    features: ['Sales Dashboard', 'Intent Mapper', 'Money Page', 'CRO Schema'],
  },
  {
    title: 'Google Search Console',
    description: 'Kết nối GSC để theo dõi traffic, từ khóa và hiệu suất trang web',
    icon: BarChart2,
    path: '/gsc',
    color: 'from-green-500 to-emerald-600',
    bgColor: 'bg-green-50',
    textColor: 'text-green-600',
    features: ['Search Analytics', 'Top Queries', 'Click-Through Rate', 'Average Position'],
  },
];

const getStats = (model) => [
  { label: 'AI Chat Model', value: model, icon: Sparkles, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { label: 'Tools Available', value: '11 Tools', icon: Zap, color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'SEO Checks', value: '50+ Checks', icon: Shield, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Performance', value: 'Real-time', icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
];

export default function Dashboard() {
  const { chat: model } = useModels();
  return (
    <div className="animate-fadeIn space-y-8">
      {/* Hero section */}
      <div className="gradient-bg rounded-2xl p-8 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-4 left-1/2 w-24 h-24 rounded-full bg-white blur-3xl" />
        </div>
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={20} className="text-yellow-300" />
            <span className="text-sm font-medium text-indigo-200">Powered by {model} Chat</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">SEO Pro Tool</h1>
          <p className="text-indigo-200 text-lg max-w-xl">
            Nền tảng SEO all-in-one với AI. Nghiên cứu từ khóa, audit website,
            phân tích đối thủ và viết content SEO chuẩn.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link to="/keywords" className="bg-white text-primary-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-indigo-50 transition-colors flex items-center gap-2 text-sm">
              <Search size={16} />
              Bắt đầu nghiên cứu từ khóa
            </Link>
            <Link to="/blog" className="bg-white/20 hover:bg-white/30 text-white font-medium px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm border border-white/30">
              <PenTool size={16} />
              Viết bài với AI
            </Link>
            <Link to="/chat" className="bg-white/20 hover:bg-white/30 text-white font-medium px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm border border-white/30">
              <MessageSquare size={16} />
              Chat GPT
            </Link>
            <Link to="/sales" className="bg-white/20 hover:bg-white/30 text-white font-medium px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm border border-white/30">
              <TrendingUp size={16} />
              Organic Sales
            </Link>
            <Link to="/images" className="bg-white/20 hover:bg-white/30 text-white font-medium px-5 py-2.5 rounded-xl transition-colors flex items-center gap-2 text-sm border border-white/30">
              <ImageIcon size={16} />
              Tạo ảnh SEO
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {getStats(model).map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                <Icon size={18} className={stat.color} />
              </div>
              <div>
                <div className={`font-bold text-lg break-all leading-none ${stat.color}`}>{stat.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tools grid */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-4">Tất cả công cụ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {getTools(model).map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.path}
                to={tool.path}
                className="card p-5 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 group"
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                    <Icon size={22} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-800 group-hover:text-primary-600 transition-colors">
                        {tool.title}
                      </h3>
                      <ArrowRight size={16} className="text-slate-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
                    </div>
                    <p className="text-sm text-slate-500 mt-1 leading-relaxed">{tool.description}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {tool.features.map((f) => (
                    <span key={f} className={`text-xs px-2 py-0.5 rounded-full ${tool.bgColor} ${tool.textColor} font-medium`}>
                      {f}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Quick start guide */}
      <div className="card p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Zap size={18} className="text-yellow-500" />
          Hướng dẫn nhanh
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '1', title: 'Cấu hình API', desc: 'Thêm OpenAI API key vào file backend/.env để kích hoạt tính năng AI', color: 'bg-indigo-600' },
            { step: '2', title: 'Nghiên cứu từ khóa', desc: 'Bắt đầu với Keyword Research để tìm cơ hội SEO trong niche của bạn', color: 'bg-blue-600' },
            { step: '3', title: 'Tối ưu & Viết bài', desc: 'Dùng Content Optimization và Blog Writer để tạo nội dung chuẩn SEO', color: 'bg-emerald-600' },
          ].map((item) => (
            <div key={item.step} className="flex gap-4">
              <div className={`w-8 h-8 ${item.color} rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 mt-0.5`}>
                {item.step}
              </div>
              <div>
                <div className="font-semibold text-slate-800 text-sm">{item.title}</div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
