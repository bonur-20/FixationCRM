// src/pages/Workspace/ClientCardPage.tsx
import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fmtDate, fmtDateOnly } from '../../utils/format';
import {
  Card,
  Row,
  Col,
  Form,
  Select,
  Input,
  Button,
  Typography,
  Skeleton,
  message,
  Space,
} from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import { actives } from '../../store/api';

type Active = {
  id: number;
  client?: string;
  msisdn?: string;
  phone?: string;
  account?: string;
  rate_plan?: string;
  balance?: string | number;
  subscription_fee?: string | number;
  branches?: string;
  departments?: string;
  status?: string;
  status_from?: string;
  days_in_status?: number;
  write_offs_date?: string;
  // фиксация
  status_call?: string;
  call_result?: string;
  abonent_answer?: string;
  note?: string;
  // кто/когда обслужил
  called_by?: string;
  called_at?: string;
};

const { Title } = Typography;
const { TextArea } = Input;

/** Подсказки для селектов */
const HINT_STATUS_CALL = ['Дозвонился', 'Не дозвонился', 'Не звонили'];
const HINT_CALL_RESULT = [
  'Нет ответа',
  'Ответили на вопрос',
  'Отказ от разговора',
  'Другой владелец номера',
  'Аппарат выкл',
  'Номер не существует',
  'Дубликат номера',
  'Статус активный',
];
const HINT_ABONENT_ANSWER = [
  'Нет ответа',
  'Временно нет потребности в интернете',
  'Финансовые трудности',
  'Забыли внести платеж',
  'Высокая стоимость ТП',
  'Не устраивает качество сети',
  'Плохое обслуживание',
  'Переезд',
  'Смена технологии',
  'Смена провайдера',
  'Абонент активный',
  'Оплатит в скором времени',
  'Другой',
];

// Визуальные константы
const LABEL_COLOR = '#111'; // цвет подписей в карточке (жирные)
const VALUE_COLOR = '#111'; // цвет значений в карточке (обычные)
const GREEN = '#52c41a';
const RED = '#ff4d4f';

// Рендер строки "подпись + значение" слева
function InfoItem({ label, value }: { label: React.ReactNode; value?: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ color: LABEL_COLOR, fontWeight: 600 }}>{label}</div>
      <div style={{ color: VALUE_COLOR }}>{value ?? '-'}</div>
    </div>
  );
}

const ClientCardPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [rec, setRec] = React.useState<Active | null>(null);
  const [form] = Form.useForm();

  // --- загрузка карточки
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await actives.retrieve(id!);
        if (!mounted) return;

        // расширяем подсказки, если пришли новые значения
        const sc = [...HINT_STATUS_CALL];
        const cr = [...HINT_CALL_RESULT];
        const aa = [...HINT_ABONENT_ANSWER];
        if (data.status_call && !sc.includes(data.status_call)) sc.unshift(data.status_call);
        if (data.call_result && !cr.includes(data.call_result)) cr.unshift(data.call_result);
        if (data.abonent_answer && !aa.includes(data.abonent_answer)) aa.unshift(data.abonent_answer);

        setRec(data);
        form.setFieldsValue({
          status_call: data.status_call,
          call_result: data.call_result,
          abonent_answer: data.abonent_answer,
          note: data.note,
        });
        // складываем опции в form (чтобы не держать отдельные состояния)
        form.setFields([
          { name: '_sc_opts', value: sc },
          { name: '_cr_opts', value: cr },
          { name: '_aa_opts', value: aa },
        ]);
      } catch (e: any) {
        message.error(e?.message || 'Не удалось загрузить карточку');
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const back = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/workspace');
  };

  const onSave = async (values: any) => {
    try {
      setSaving(true);
      await actives.patchFixation(id!, {
        status_call: values.status_call,
        call_result: values.call_result,
        abonent_answer: values.abonent_answer,
        note: values.note || '',
      });
      message.success('Сохранено');
      back();
    } catch (e: any) {
      message.error(e?.payload?.detail || e?.message || 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  // значения для селектов
  const scOptions: string[] = form.getFieldValue('_sc_opts') || HINT_STATUS_CALL;
  const crOptions: string[] = form.getFieldValue('_cr_opts') || HINT_CALL_RESULT;
  const aaOptions: string[] = form.getFieldValue('_aa_opts') || HINT_ABONENT_ANSWER;

  // наблюдаем значения полей, чтобы подсвечивать метки
  const wStatusCall = Form.useWatch('status_call', form);
  const wCallResult = Form.useWatch('call_result', form);
  const wAnswer = Form.useWatch('abonent_answer', form);

  return (
    <div style={{ padding: '16px 24px' }}>
      <Space style={{ marginBottom: 12 }}>
        {/* Синий "линк" вместо обычной кнопки */}
        <Button
          type="link"
          icon={<LeftOutlined />}
          onClick={back}
          style={{ paddingLeft: 0, color: '#1677ff', fontSize: 15 }}
        >
          Назад к таблице
        </Button>

        <Title level={4} style={{ margin: 0, fontWeight: 700 }}>
          Карточка клиента
        </Title>
      </Space>

      {loading ? (
        <Skeleton active paragraph={{ rows: 12 }} />
      ) : (
        <Row gutter={16}>
          {/* Левая колонка — информация */}
          <Col span={10}>
            <Card title="Информация о клиенте" styles={{ header: { fontWeight: 700 } }}>
              <InfoItem label="Клиент:" value={rec?.client} />

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="MSISDN:" value={rec?.msisdn} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Телефон:" value={rec?.phone} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Аккаунт:" value={rec?.account} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Баланс:" value={rec?.balance} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Тарифный план:" value={rec?.rate_plan} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Абон плата:" value={rec?.subscription_fee} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Филиал:" value={rec?.branches} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Департамент:" value={rec?.departments} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Статус:" value={rec?.status} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Дней в статусе:" value={rec?.days_in_status} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Дата списания АП:" value={fmtDate(rec?.write_offs_date)} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Дата с которой Статус:" value={fmtDate(rec?.status_from)} />
                </Col>
              </Row>

              <Row gutter={12}>
                <Col span={12}>
                  <InfoItem label="Кто обслужил:" value={rec?.called_by} />
                </Col>
                <Col span={12}>
                  <InfoItem label="Дата обслуживания:" value={fmtDate(rec?.called_at)} />
                </Col>
              </Row>
            </Card>
          </Col>

          {/* Правая колонка — форма */}
          <Col span={14}>
            <Card title="Форма обработки клиента" styles={{ header: { fontWeight: 700 } }}>
              <Form
                form={form}
                layout="vertical"
                initialValues={{
                  status_call: rec?.status_call,
                  call_result: rec?.call_result,
                  abonent_answer: rec?.abonent_answer,
                  note: rec?.note || '',
                }}
                onFinish={onSave}
              >
                <Row gutter={12}>
                  <Col span={8}>
                    <Form.Item
                      name="status_call"
                      // динамичный цвет подписи
                      label={
                        <span style={{ color: wStatusCall ? GREEN : RED, fontWeight: 600 }}>
                          Статус звонка
                        </span>
                      }
                      rules={[{ required: true, message: 'Укажите статус звонка' }]}
                    >
                      <Select
                        showSearch
                        options={scOptions.map((v) => ({ value: v, label: v }))}
                        placeholder="Выберите..."
                        filterOption={(input, opt) =>
                          (opt?.label as string).toLowerCase().includes(input.toLowerCase())
                        }
                      />
                    </Form.Item>
                  </Col>

                  <Col span={8}>
                    <Form.Item
                      name="call_result"
                      label={
                        <span style={{ color: wCallResult ? GREEN : RED, fontWeight: 600 }}>
                          Результат обзвона
                        </span>
                      }
                      rules={[{ required: true, message: 'Укажите результат обзвона' }]}
                    >
                      <Select
                        showSearch
                        options={crOptions.map((v) => ({ value: v, label: v }))}
                        placeholder="Выберите..."
                        filterOption={(input, opt) =>
                          (opt?.label as string).toLowerCase().includes(input.toLowerCase())
                        }
                      />
                    </Form.Item>
                  </Col>

                  <Col span={8}>
                    <Form.Item
                      name="abonent_answer"
                      label={
                        <span style={{ color: wAnswer ? GREEN : RED, fontWeight: 600 }}>
                          Ответ абонента
                        </span>
                      }
                      rules={[{ required: true, message: 'Укажите ответ абонента' }]}
                    >
                      <Select
                        showSearch
                        options={aaOptions.map((v) => ({ value: v, label: v }))}
                        placeholder="Выберите..."
                        filterOption={(input, opt) =>
                          (opt?.label as string).toLowerCase().includes(input.toLowerCase())
                        }
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  name="note"
                  label={<span style={{ fontWeight: 600 }}>Примечания</span>}
                  rules={[{ max: 1000, message: 'Не более 1000 символов' }]}
                >
                  <TextArea
                    placeholder="Введите дополнительные примечания к обращению…"
                    rows={6}
                    showCount
                    maxLength={1000}
                  />
                </Form.Item>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    type="primary"
                    icon={<SaveOutlined />}
                    htmlType="submit"
                    loading={saving}
                  >
                    Сохранить
                  </Button>
                </div>
              </Form>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default ClientCardPage;
